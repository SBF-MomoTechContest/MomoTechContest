"""Silver report projection and Gold snapshot registry for the SQLite demo.

SQL is selected by semantic metric. Agent text never becomes executable SQL.
"""
import json
import sqlite3
import time
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from .dashboard import CATALOG, MIN_COHORT, build_spec, canonical_question, validate_plan
from .dashboard_design import RuleDesigner
from .query_templates import METRICS, TEMPLATE_VERSION, compile_query
from .store import SQLiteStore

TEMPLATES = {metric: item["id"] for metric, item in METRICS.items()}


class UnsupportedGoldMetric(ValueError):
    pass


def publish_silver_report(store: SQLiteStore, *, report_id: str, user_id: str, occurred_at: datetime,
                          amount: int, recovery_days: int | None, anomaly_level: str | None,
                          has_goal: bool, model_version: str, impact_score: float | None = None) -> bool:
    """Idempotent actual-report projection; a new row advances Silver revision."""
    if occurred_at.tzinfo is None or amount <= 0 or (recovery_days is not None and recovery_days < 0):
        raise ValueError("invalid silver report")
    if anomaly_level not in (None, "low", "medium", "high"):
        raise ValueError("invalid anomaly level")
    if impact_score is not None and (type(impact_score) not in (int, float) or not 0 <= impact_score <= 1):
        raise ValueError("invalid impact score")
    with store._connect() as db:
        cursor = db.execute("""INSERT OR IGNORE INTO silver_reports
            (report_id,user_id,occurred_at,amount,recovery_days,anomaly_level,has_goal,model_version,impact_score)
            VALUES (?,?,?,?,?,?,?,?,?)""", (report_id, user_id, occurred_at.astimezone(timezone.utc).isoformat(),
            amount, recovery_days, anomaly_level, int(has_goal), model_version, impact_score))
        if cursor.rowcount:
            db.execute("UPDATE medallion_state SET silver_revision=silver_revision+1 WHERE id=1")
        return bool(cursor.rowcount)


def save_definition(store: SQLiteStore, owner_id: str, plan: dict, *, kind: str = "dynamic") -> dict:
    plan = validate_plan(plan)
    if kind == "dynamic":
        plan["question"] = canonical_question(plan)
    metric = plan["metric"]
    if metric not in TEMPLATES:
        raise UnsupportedGoldMetric(f"no Gold template for {metric}")
    if kind not in ("dynamic", "default"):
        raise ValueError("invalid dashboard kind")
    definition_id = str(uuid4())
    with store._connect() as db:
        db.execute("""INSERT INTO gold_definitions
            (id,owner_id,kind,plan_json,template_id,template_version,created_at)
            VALUES (?,?,?,?,?,?,?)""", (definition_id, owner_id, kind, json.dumps(plan),
            TEMPLATES[metric], TEMPLATE_VERSION, datetime.now(timezone.utc).isoformat()))
    return {"id": definition_id, "kind": kind, "plan": plan, "template_id": TEMPLATES[metric],
            "template_version": TEMPLATE_VERSION}


def ensure_default_definitions(store: SQLiteStore) -> list[str]:
    defaults = (
        ("default-impact-v4", "impact_score", ["distribution", "kpi", "amount_comparison"]),
        ("default-anomaly-v2", "anomaly_level", ["distribution", "time_series"]),
    )
    with store._connect() as db:
        for row in db.execute("SELECT id,plan_json FROM gold_definitions WHERE kind='dynamic'").fetchall():
            plan = validate_plan(json.loads(row["plan_json"]))
            if plan["metric"] not in ("impact_score", "anomaly_level"):
                continue
            legacy_layouts = ({("distribution", "kpi"), ("distribution", "kpi", "time_series"),
                               ("distribution", "kpi", "cohort_bar"), ("distribution", "cohort_bar")}
                              if plan["metric"] == "impact_score" else
                              {("distribution",), ("distribution", "cohort_bar")})
            if tuple(plan["blocks"]) not in legacy_layouts:
                continue
            desired = RuleDesigner().design(plan, CATALOG[plan["metric"]]["blocks"])
            if plan["blocks"] != desired:
                plan["blocks"] = desired
                plan["question"] = canonical_question(plan)
                db.execute("UPDATE gold_definitions SET plan_json=? WHERE id=?", (json.dumps(plan), row["id"]))
                db.execute("DELETE FROM gold_snapshots WHERE definition_id=?", (row["id"],))
        for definition_id, metric, blocks in defaults:
            plan = validate_plan({"question": f"Tổng quan {metric}", "metric": metric,
                                  "cohort": "all", "period_days": 90, "comparison": None, "blocks": blocks})
            plan["question"] = canonical_question(plan)
            db.execute("""INSERT OR IGNORE INTO gold_definitions
                (id,owner_id,kind,plan_json,template_id,template_version,created_at)
                VALUES (?,?,?,?,?,?,?)""", (definition_id, "system", "default", json.dumps(plan),
                TEMPLATES[metric], TEMPLATE_VERSION, datetime.now(timezone.utc).isoformat()))
    return [item[0] for item in defaults]


def refresh_gold(store: SQLiteStore, definition_id: str, *, min_cohort: int = MIN_COHORT,
                 now: datetime | None = None) -> dict:
    """Rebuild stale snapshot from approved Silver-only SQL, then atomically replace it."""
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("now requires timezone")
    with store._connect() as db:
        definition = db.execute("SELECT * FROM gold_definitions WHERE id=?", (definition_id,)).fetchone()
        if definition is None:
            raise KeyError("dashboard not found")
        plan = validate_plan(json.loads(definition["plan_json"]))
        display_question = canonical_question(plan)
        metric = plan["metric"]
        if definition["template_id"] != TEMPLATES.get(metric) or definition["template_version"] != TEMPLATE_VERSION:
            raise UnsupportedGoldMetric("definition template needs migration")
        state = db.execute("SELECT silver_revision,admin_demo_mode FROM medallion_state WHERE id=1").fetchone()
        revision = state["silver_revision"]
        dataset = "synthetic" if state["admin_demo_mode"] else "live"
        snapshot = db.execute("SELECT * FROM gold_snapshots WHERE definition_id=?", (definition_id,)).fetchone()
        if (snapshot and snapshot["source_revision"] == revision and
                now - datetime.fromisoformat(snapshot["built_at"]) < timedelta(hours=1)):
            cached = json.loads(snapshot["payload_json"])
            if cached.get("data_origin") == dataset and cached.get("insight_version") == "v3":
                cached["question"] = display_question
                for block in cached.get("blocks", []):
                    block["question"] = display_question
                return cached
        compiled = compile_query(metric, plan["cohort"], plan["period_days"], now, dataset=dataset)
        deadline = time.monotonic() + 2.0
        db.set_progress_handler(lambda: 1 if time.monotonic() > deadline else 0, 1000)
        try:
            rows = db.execute(compiled.rows_sql, compiled.parameters).fetchall()
            # Suppress the whole snapshot to avoid complementary disclosure from totals.
            total = db.execute(compiled.total_sql, compiled.parameters).fetchone()[0]
            scalar = (db.execute(compiled.scalar_sql, compiled.parameters).fetchone()[0]
                      if compiled.scalar_sql and total >= min_cohort and
                      all(row["cohort_count"] >= min_cohort for row in rows) else None)
            trend_rows = db.execute(compiled.trend_sql, compiled.parameters).fetchall() if "time_series" in plan["blocks"] else []
            amount_rows = db.execute(compiled.amount_sql, compiled.parameters).fetchall() if "amount_comparison" in plan["blocks"] else []
        except Exception as exc:
            if (isinstance(exc, sqlite3.OperationalError) and "interrupted" in str(exc).lower()) or getattr(exc, "sqlstate", None) == "57014":
                raise TimeoutError("Gold query budget exceeded") from exc
            raise
        finally:
            db.set_progress_handler(None, 0)
        if metric in ("high_impact_rate_by_group", "high_anomaly_rate_by_group"):
            aggregates = {"cohort_count": total,
                          "cells": [{"count": row["cohort_count"], "high_users": row["high_users"]} for row in rows],
                          "values": [{"bucket": f"goal-{row['has_goal']}-large-{row['large_spend']}",
                                      "users": row["cohort_count"], "events": row["event_count"],
                                      "high_events": row["high_events"], "high_users": row["high_users"],
                                      "rate": round(100 * row["high_events"] / row["event_count"], 1)}
                                     for row in rows]}
        else:
            counts = [row["cohort_count"] for row in rows]
            aggregates = {"cohort_count": total, "cells": [{"count": count} for count in counts],
                          "values": [{"bucket": row["bucket"], "users": row["cohort_count"],
                                      "events": row["event_count"]} for row in rows]}
        if scalar is not None:
            aggregates["kpi"] = {"value": round(scalar, 1), "label":
                                 "Điểm áp lực trung bình" if metric == "impact_score" else "Trung bình thời gian phục hồi ước tính"}
        first_month = (now - timedelta(days=plan["period_days"])).strftime("%Y-%m")
        current_month = now.strftime("%Y-%m")
        aggregates["trend"] = [{"bucket": row["bucket"], "users": row["cohort_count"], "events": row["event_count"],
                                **({"high_events": row["high_events"], "high_users": row["high_users"],
                                    "rate": round(100 * row["high_events"] / row["event_count"], 1)}
                                   if metric == "anomaly_level" else {})}
                               for row in trend_rows if row["cohort_count"] >= min_cohort
                               and (metric != "anomaly_level" or row["high_users"] >= min_cohort)
                               and first_month < row["bucket"] < current_month]
        if "amount_comparison" in plan["blocks"]:
            aggregates["amount_comparison"] = [{"bucket": row["bucket"], "users": row["cohort_count"],
                                                "events": row["event_count"], "score": round(row["avg_score"], 1)}
                                               for row in amount_rows]
        payload = build_spec({**plan, "question": display_question}, aggregates, min_cohort)
        payload.update({"definition_id": definition_id, "question": display_question, "data_origin": dataset,
                        "insight_version": "v3",
                        "source_revision": revision,
                        "built_at": now.astimezone(timezone.utc).isoformat(), "template_id": definition["template_id"]})
        db.execute("""INSERT INTO gold_snapshots(definition_id,source_revision,built_at,payload_json)
            VALUES (?,?,?,?) ON CONFLICT(definition_id) DO UPDATE SET
            source_revision=excluded.source_revision,built_at=excluded.built_at,payload_json=excluded.payload_json""",
            (definition_id, revision, payload["built_at"], json.dumps(payload)))
        return payload


def refresh_registered_gold(store: SQLiteStore) -> list[dict]:
    """Worker entry point: refresh saved and default dashboards after Silver changes."""
    ensure_default_definitions(store)
    with store._connect() as db:
        ids = [row[0] for row in db.execute("SELECT id FROM gold_definitions ORDER BY id")]
    return [refresh_gold(store, definition_id) for definition_id in ids]


def main():
    import argparse
    import os
    from pathlib import Path

    parser = argparse.ArgumentParser(description="Refresh saved Gold dashboard snapshots")
    parser.add_argument("--db", default=os.getenv("FINPATH_DB_PATH", str(Path(__file__).resolve().parent.parent / "data" / "finpath.db")))
    args = parser.parse_args()
    snapshots = refresh_registered_gold(SQLiteStore(args.db))
    print(json.dumps({"refreshed": len(snapshots), "ready": sum(x["status"] == "ready" for x in snapshots)}))


if __name__ == "__main__":
    main()
