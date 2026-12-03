from datetime import date

from finpath.medallion import ensure_default_definitions, refresh_gold, save_definition
from finpath.store import SQLiteStore
from scripts.seed_admin_cohort import seed, set_live


def test_synthetic_admin_cohort_is_separate_and_repeatable(tmp_path):
    store = SQLiteStore(str(tmp_path / "admin-demo.db"))
    default_ids = ensure_default_definitions(store)
    assert all(refresh_gold(store, definition_id)["status"] == "suppressed" for definition_id in default_ids)
    summary = seed(store, date.today())
    assert summary["inserted"] == 1030
    assert seed(store, date.today())["inserted"] == 0
    for definition_id in default_ids:
        snapshot = refresh_gold(store, definition_id)
        assert snapshot["status"] == "ready"
        assert snapshot["data_origin"] == "synthetic"
        assert snapshot["cohort_count"] == 1030
        assert all(row["users"] >= 50 for row in snapshot["blocks"][0]["data"])
        counts = [row["events"] for row in snapshot["blocks"][0]["data"]]
        assert max(counts) > min(counts) * 1.4
        trend = next((block for block in snapshot["blocks"] if block["type"] == "time_series"), None)
        assert trend is not None and len(trend["data"]) >= 2
        assert all(row["users"] >= 50 for row in trend["data"])
    for cohort, expected in (("large_spend", 580), ("has_goal", 525), ("no_goal", 505)):
        plan = {"question": "Tác động mẫu", "metric": "impact_score", "cohort": cohort,
                "period_days": 90, "comparison": None, "blocks": ["distribution", "kpi"]}
        definition = save_definition(store, "contest-admin", plan)
        snapshot = refresh_gold(store, definition["id"])
        assert snapshot["status"] == "ready"
        assert snapshot["cohort_count"] == expected
        assert all(row["users"] >= 50 for row in snapshot["blocks"][0]["data"])
    set_live(store)
    live = refresh_gold(store, default_ids[0])
    assert live["status"] == "suppressed"
    assert live["data_origin"] == "live"
