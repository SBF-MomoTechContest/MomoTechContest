"""Populate synthetic Silver report facts to exercise every admin Gold cohort."""
from __future__ import annotations

import argparse
import sys
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from finpath.medallion import publish_silver_report, refresh_registered_gold  # noqa: E402
from finpath.store import SQLiteStore  # noqa: E402
from finpath.postgres_store import PostgresStore  # noqa: E402
import os


DEFAULT_DB = Path(__file__).resolve().parents[1] / "data" / "finpath.db"
LEVELS = {"low": (0.16, 18), "medium": (0.49, 45), "high": (0.82, 72)}
EXTRA_USERS = {
    "low": ((0, 5), (0, 5)),
    "medium": ((10, 35), (20, 35)),
    "high": ((25, 50), (25, 100)),
}


def seed(store: SQLiteStore, as_of: date, per_cell: int = 60) -> dict:
    if per_cell < 50:
        raise ValueError("each synthetic cell must contain at least 50 distinct users")
    inserted = 0
    for level, (score, recovery_days) in LEVELS.items():
        for has_goal in (False, True):
            for large_spend in (False, True):
                cell_size = per_cell + EXTRA_USERS[level][int(has_goal)][int(large_spend)]
                for index in range(cell_size):
                    key = f"{level}-{int(has_goal)}-{int(large_spend)}-{index:03d}"
                    span = 50 if level == "high" else 70 if level == "medium" else 85
                    day = as_of - timedelta(days=1 + (index * 17 + int(has_goal) * 7 + int(large_spend) * 11) % span)
                    occurred_at = datetime.combine(day, time(13, index % 60), tzinfo=timezone.utc)
                    variation = ((index * 37 + int(has_goal) * 5 + int(large_spend) * 9) % 17) - 8
                    amount = (3_250_000 + (index * 41_000) % 1_650_000 if large_spend
                              else 420_000 + (index * 29_000) % 1_850_000)
                    signal = (index * 37 + int(has_goal) * 11 + int(large_spend) * 23 +
                              {"low": 7, "medium": 31, "high": 59}[level]) % 100
                    high_cutoff = {"low": 20, "medium": 32, "high": 48}[level]
                    anomaly = "high" if signal < high_cutoff else "medium" if signal < high_cutoff + 30 else "low"
                    inserted += publish_silver_report(
                        store, report_id=f"demo-cohort-v6:{key}", user_id=f"demo-cohort-v6-{key}",
                        occurred_at=occurred_at, amount=amount,
                        recovery_days=recovery_days + variation, anomaly_level=anomaly, has_goal=has_goal,
                        model_version="synthetic-admin-v6", impact_score=round(score + variation / 100, 3),
                    )
                    if index % 5 == 0:
                        earlier = datetime.combine(day - timedelta(days=2), time(9, index % 60), tzinfo=timezone.utc)
                        inserted += publish_silver_report(
                            store, report_id=f"demo-cohort-v6:{key}:earlier", user_id=f"demo-cohort-v6-{key}",
                            occurred_at=earlier, amount=amount + 35_000,
                            recovery_days=recovery_days + variation + 2, anomaly_level=anomaly, has_goal=has_goal,
                            model_version="synthetic-admin-v6", impact_score=round(score + variation / 100 + 0.02, 3),
                        )
    with store._connect() as db:
        db.execute("UPDATE medallion_state SET admin_demo_mode=1 WHERE id=1")
        total = db.execute("SELECT COUNT(DISTINCT user_id) FROM silver_reports WHERE user_id LIKE 'demo-cohort-v6-%'").fetchone()[0]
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
    store = (PostgresStore(os.environ["FINPATH_DATABASE_URL"]) if os.getenv("FINPATH_DATABASE_URL")
             else SQLiteStore(str(args.db.resolve())))
    if args.mode == "live":
        set_live(store)
        print("admin Gold mode=live; synthetic Silver facts remain stored but are excluded")
    else:
        summary = seed(store, args.as_of)
        snapshots = refresh_registered_gold(store)
        print({**summary, "dashboards_ready": sum(item["status"] == "ready" for item in snapshots)})


if __name__ == "__main__":
    main()
