from datetime import date
import json

from finpath.medallion import ensure_default_definitions, refresh_gold, save_definition
from finpath.store import SQLiteStore
from scripts.seed_admin_cohort import seed, set_live


def test_synthetic_admin_cohort_is_separate_and_repeatable(tmp_path):
    store = SQLiteStore(str(tmp_path / "admin-demo.db"))
    default_ids = ensure_default_definitions(store)
    assert all(refresh_gold(store, definition_id)["status"] == "suppressed" for definition_id in default_ids)
    summary = seed(store, date.today())
    assert summary["inserted"] > 1030
    assert summary["synthetic_users"] == 1030
    assert seed(store, date.today())["inserted"] == 0
    for definition_id in default_ids:
        snapshot = refresh_gold(store, definition_id)
        assert snapshot["status"] == "ready"
        assert snapshot["data_origin"] == "synthetic"
        assert snapshot["cohort_count"] == 1030
        assert sum(row["events"] for row in snapshot["blocks"][0]["data"]) > snapshot["cohort_count"]
        assert all(row["users"] >= 50 for row in snapshot["blocks"][0]["data"])
        counts = [row["events"] for row in snapshot["blocks"][0]["data"]]
        if definition_id == "default-impact-v4":
            assert max(counts) > min(counts) * 1.4
        trend = next((block for block in snapshot["blocks"] if block["type"] == "time_series"), None)
        amount = next((block for block in snapshot["blocks"] if block["type"] == "amount_comparison"), None)
        if trend:
            assert len(trend["data"]) >= 2
            assert all(row["users"] >= 50 and row["high_users"] >= 50 for row in trend["data"])
            assert all(0 <= row["rate"] <= 100 for row in trend["data"])
        else:
            assert amount is not None and len(amount["data"]) == 2
            assert all(row["users"] >= 50 for row in amount["data"])
            assert amount["data"][0]["score"] != amount["data"][1]["score"]
    for cohort, expected in (("large_spend", 590), ("has_goal", 545), ("no_goal", 485)):
        plan = {"question": "Tác động mẫu", "metric": "impact_score", "cohort": cohort,
                "period_days": 90, "comparison": None, "blocks": ["distribution", "kpi"]}
        definition = save_definition(store, "contest-admin", plan)
        snapshot = refresh_gold(store, definition["id"])
        assert snapshot["status"] == "ready"
        assert snapshot["cohort_count"] == expected
        assert all(row["users"] >= 50 for row in snapshot["blocks"][0]["data"])
    comparison = save_definition(store, "contest-admin", {
        "question": "Nhóm nào có tỷ lệ cao nhất?", "metric": "high_impact_rate_by_group", "cohort": "all",
        "period_days": 90, "comparison": None, "blocks": ["cohort_bar"]})
    compared = refresh_gold(store, comparison["id"])
    assert compared["status"] == "ready"
    ranked = sorted(compared["blocks"][0]["data"], key=lambda row: row["rate"], reverse=True)
    assert len(ranked) == 4
    assert ranked[0]["bucket"] == "goal-1-large-1"
    assert ranked[0]["rate"] > ranked[-1]["rate"] + 8
    assert all(row["high_users"] >= 50 and row["users"] >= 50 for row in ranked)
    anomaly_comparison = save_definition(store, "contest-admin", {
        "question": "Nhóm nào khác thường mức cao?", "metric": "high_anomaly_rate_by_group", "cohort": "all",
        "period_days": 90, "comparison": None, "blocks": ["cohort_bar"]})
    anomaly_snapshot = refresh_gold(store, anomaly_comparison["id"])
    assert anomaly_snapshot["status"] == "ready"
    anomaly_rates = [row["rate"] for row in anomaly_snapshot["blocks"][0]["data"]]
    assert anomaly_rates != [row["rate"] for row in compared["blocks"][0]["data"]]
    legacy = save_definition(store, "contest-admin", {
        "question": "Dashboard cũ", "metric": "impact_score", "cohort": "all",
        "period_days": 90, "comparison": None, "blocks": ["distribution", "kpi", "time_series"]})
    assert ensure_default_definitions(store) == default_ids
    with store._connect() as db:
        migrated = json.loads(db.execute("SELECT plan_json FROM gold_definitions WHERE id=?",
                                         (legacy["id"],)).fetchone()[0])
    assert migrated["blocks"] == ["distribution", "kpi", "amount_comparison"]
    assert refresh_gold(store, legacy["id"])["status"] == "ready"
    set_live(store)
    live = refresh_gold(store, default_ids[0])
    assert live["status"] == "suppressed"
    assert live["data_origin"] == "live"
