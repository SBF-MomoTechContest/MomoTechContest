"""Semantic query compiler: fixed identifiers, bound values, Silver-only reads."""
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

TEMPLATE_VERSION = "v1"
METRICS = {
    "impact_score": {
        "id": "impact_distribution_v2",
        "bucket": "CASE WHEN impact_score < 0.33 THEN 'low' WHEN impact_score < 0.66 THEN 'medium' ELSE 'high' END",
        "present": "impact_score IS NOT NULL",
    },
    "recovery_days": {
        "id": "recovery_distribution_v1",
        "bucket": "CASE WHEN recovery_days <= 30 THEN '0-30' WHEN recovery_days <= 60 THEN '31-60' ELSE '61+' END",
        "present": "recovery_days IS NOT NULL",
    },
    "anomaly_level": {
        "id": "anomaly_distribution_v1",
        "bucket": "anomaly_level",
        "present": "anomaly_level IS NOT NULL",
    },
    "high_impact_rate_by_group": {
        "id": "high_impact_goal_amount_v1",
        "present": "impact_score IS NOT NULL",
    },
    "high_anomaly_rate_by_group": {
        "id": "high_anomaly_goal_amount_v1",
        "present": "anomaly_level IS NOT NULL",
    },
}
COHORTS = {
    "all": ("1=1", ()),
    "large_spend": ("amount >= ?", (3_000_000,)),
    "has_goal": ("has_goal = ?", (1,)),
    "no_goal": ("has_goal = ?", (0,)),
}


@dataclass(frozen=True)
class CompiledQuery:
    template_id: str
    rows_sql: str
    total_sql: str
    parameters: tuple
    scalar_sql: str | None
    trend_sql: str
    amount_sql: str | None = None


def compile_query(metric: str, cohort: str, period_days: int, now: datetime,
                  dataset: str | None = None) -> CompiledQuery:
    if metric not in METRICS or cohort not in COHORTS or type(period_days) is not int or not 1 <= period_days <= 365:
        raise ValueError("unsupported semantic query")
    if dataset not in (None, "live", "synthetic"):
        raise ValueError("unsupported dataset")
    if now.tzinfo is None:
        raise ValueError("timezone required")
    item = METRICS[metric]
    condition, values = COHORTS[cohort]
    scope = (" AND user_id NOT LIKE ?" if dataset == "live" else
             " AND user_id LIKE ?" if dataset == "synthetic" else "")
    where = f"occurred_at >= ? AND {condition} AND {item['present']}{scope}"
    cutoff = (now - timedelta(days=period_days)).astimezone(timezone.utc).isoformat()
    parameters = (cutoff, *values, *(("demo-cohort-v6-%",) if dataset == "synthetic" else
                                    ("demo-cohort-%",) if dataset == "live" else ()))
    if metric in ("high_impact_rate_by_group", "high_anomaly_rate_by_group"):
        if cohort != "all":
            raise ValueError("group comparison requires all cohorts")
        high = "impact_score >= 0.66" if metric == "high_impact_rate_by_group" else "anomaly_level = 'high'"
        group_sql = ("SELECT has_goal, CASE WHEN amount >= 3000000 THEN 1 ELSE 0 END AS large_spend, "
                     "COUNT(DISTINCT user_id) AS cohort_count, COUNT(*) AS event_count, "
                     f"COUNT(DISTINCT CASE WHEN {high} THEN user_id END) AS high_users, "
                     f"SUM(CASE WHEN {high} THEN 1 ELSE 0 END) AS high_events "
                     f"FROM silver_reports WHERE {where} GROUP BY has_goal, large_spend ORDER BY has_goal, large_spend")
        return CompiledQuery(item["id"], group_sql,
                             f"SELECT COUNT(DISTINCT user_id) FROM silver_reports WHERE {where}",
                             parameters, None, "")
    return CompiledQuery(
        template_id=item["id"],
        rows_sql=(f"SELECT {item['bucket']} AS bucket, COUNT(DISTINCT user_id) AS cohort_count, "
                  f"COUNT(*) AS event_count FROM silver_reports WHERE {where} GROUP BY bucket ORDER BY bucket"),
        total_sql=f"SELECT COUNT(DISTINCT user_id) FROM silver_reports WHERE {where}",
        parameters=parameters,
        scalar_sql=(f"SELECT AVG(recovery_days) FROM silver_reports WHERE {where}" if metric == "recovery_days"
                    else f"SELECT AVG(impact_score)*100 FROM silver_reports WHERE {where}" if metric == "impact_score"
                    else None),
        trend_sql=(f"SELECT strftime('%Y-%m',occurred_at) AS bucket, COUNT(DISTINCT user_id) AS cohort_count, "
                   "COUNT(DISTINCT CASE WHEN anomaly_level = 'high' THEN user_id END) AS high_users, "
                   "SUM(CASE WHEN anomaly_level = 'high' THEN 1 ELSE 0 END) AS high_events, "
                   f"COUNT(*) AS event_count FROM silver_reports WHERE {where} "
                   "GROUP BY strftime('%Y-%m',occurred_at) ORDER BY bucket" if metric == "anomaly_level" else
                   f"SELECT strftime('%Y-%m',occurred_at) AS bucket, COUNT(DISTINCT user_id) AS cohort_count, "
                   f"COUNT(*) AS event_count FROM silver_reports WHERE {where} "
                   "GROUP BY strftime('%Y-%m',occurred_at) ORDER BY bucket"),
        amount_sql=("SELECT CASE WHEN amount >= 3000000 THEN 'large' ELSE 'regular' END AS bucket, "
                    "COUNT(DISTINCT user_id) AS cohort_count, COUNT(*) AS event_count, "
                    f"AVG(impact_score)*100 AS avg_score FROM silver_reports WHERE {where} "
                    "GROUP BY bucket ORDER BY bucket" if metric == "impact_score" else None),
    )
