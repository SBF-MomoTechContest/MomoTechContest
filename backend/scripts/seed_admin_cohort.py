"""Populate synthetic Silver report facts to exercise every admin Gold cohort."""
from __future__ import annotations

import argparse
import sys
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from finpath.medallion import publish_silver_report, refresh_registered_gold  # noqa: E402
from finpath.store import SQLiteStore  # noqa: E402


DEFAULT_DB = Path(__file__).resolve().parents[1] / "data" / "finpath.db"
LEVELS = {"low": (0.16, 18), "medium": (0.49, 45), "high": (0.82, 72)}


def seed(store: SQLiteStore, as_of: date, per_cell: int = 60) -> dict:
    if per_cell < 50:
        raise ValueError("each synthetic cell must contain at least 50 distinct users")
    inserted = 0
    for level, (score, recovery_days) in LEVELS.items():
        for has_goal in (False, True):
            for large_spend in (False, True):
                for index in range(per_cell):
                    key = f"{level}-{int(has_goal)}-{int(large_spend)}-{index:03d}"
                    day = as_of - timedelta(days=1 + index % 75)
                    occurred_at = datetime.combine(day, time(13, index % 60), tzinfo=timezone.utc)
                    inserted += publish_silver_report(
                        store, report_id=f"demo-cohort-v1:{key}", user_id=f"demo-cohort-v1-{key}",
                        occurred_at=occurred_at, amount=3_500_000 if large_spend else 650_000,
                        recovery_days=recovery_days, anomaly_level=level, has_goal=has_goal,
                        model_version="synthetic-admin-v1", impact_score=score,
                    )
    with store._connect() as db:
        db.execute("UPDATE medallion_state SET admin_demo_mode=1 WHERE id=1")
        total = db.execute("SELECT COUNT(*) FROM silver_reports WHERE user_id LIKE 'demo-cohort-v1-%'").fetchone()[0]
    return {"inserted": inserted, "synthetic_users": total, "mode": "demo"}


def set_live(store: SQLiteStore) -> None:
    with store._connect() as db:
        db.execute("UPDATE medallion_state SET admin_demo_mode=0 WHERE id=1")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB)
    parser.add_argument("--as-of", type=date.fromisoformat, default=datetime.now(timezone.utc).date())
    parser.add_argument("--mode", choices=("demo", "live"), default="demo")
    args = parser.parse_args()
    store = SQLiteStore(str(args.db.resolve()))
    if args.mode == "live":
        set_live(store)
        print("admin Gold mode=live; synthetic Silver facts remain stored but are excluded")
    else:
        summary = seed(store, args.as_of)
        snapshots = refresh_registered_gold(store)
        print({**summary, "dashboards_ready": sum(item["status"] == "ready" for item in snapshots)})


if __name__ == "__main__":
    main()
