"""Insert a repeatable, synthetic 90-day VND history for the contest user."""
from __future__ import annotations

import argparse
import hashlib
import sys
from collections import Counter
from datetime import date, datetime, time, timedelta
from pathlib import Path
from uuid import uuid4
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from finpath.domain import Transaction
from finpath.store import SQLiteStore
from finpath.postgres_store import PostgresStore
import os


LOCAL_TZ = ZoneInfo("Asia/Ho_Chi_Minh")
DEFAULT_DB = Path(__file__).resolve().parents[1] / "data" / "finpath.db"


def varied_amount(day: date, category: str, low: int, high: int, step: int = 1_000) -> int:
    digest = hashlib.sha256(f"finpath-demo-v1:{day.isoformat()}:{category}".encode()).digest()
    choices = (high - low) // step + 1
    return low + int.from_bytes(digest[:4], "big") % choices * step


def sample_history(as_of: date, days: int = 90):
    """Yield ordinary income/spending with stable calendar-date amounts and keys."""
    for offset in range(days, 0, -1):
        day = as_of - timedelta(days=offset)
        weekday = day.weekday()
        events = []
        if day.day == 5:
            events.append(("salary", "in", 18_000_000, time(9, 5)))
        if day.day == 6:
            events.append(("rent", "out", 5_500_000, time(19, 0)))
        if day.day == 10:
            events.append(("utilities", "out", varied_amount(day, "utilities", 980_000, 1_220_000, 10_000), time(20, 0)))
        if day.day == 12:
            events.append(("phone", "out", 180_000, time(18, 30)))
        if weekday in (0, 2, 4):
            events.append(("meal-commute", "out", varied_amount(day, "meal-commute", 95_000, 165_000, 5_000), time(12, 25)))
        if weekday in (1, 5):
            events.append(("groceries", "out", varied_amount(day, "groceries", 155_000, 290_000, 5_000), time(18, 15)))
        if weekday == 6:
            events.append(("leisure", "out", varied_amount(day, "leisure", 110_000, 300_000, 5_000), time(16, 10)))
        if day.month == 10 and day.day == 18:
            events.append(("health", "out", 860_000, time(14, 20)))
        if day.month == 11 and day.day == 16:
            events.append(("repair", "out", 2_450_000, time(15, 40)))
        if day.month == 11 and day.day == 22:
            events.append(("freelance", "in", 2_800_000, time(10, 35)))
        for category, direction, amount, at in events:
            occurred_at = datetime.combine(day, at, tzinfo=LOCAL_TZ)
            key = f"demo-history-v1:{day.isoformat()}:{category}"
            yield Transaction(str(uuid4()), "contest-user", amount, direction, occurred_at,
                              f"demo:{category}", 1.0), key


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB)
    parser.add_argument("--as-of", type=date.fromisoformat, default=datetime.now(LOCAL_TZ).date())
    args = parser.parse_args()
    store = (PostgresStore(os.environ["FINPATH_DATABASE_URL"]) if os.getenv("FINPATH_DATABASE_URL")
             else SQLiteStore(str(args.db.resolve())))
    inserted = 0
    totals = Counter()
    for transaction, key in sample_history(args.as_of):
        _, duplicate = store.ingest(transaction, key)
        if not duplicate:
            inserted += 1
            totals[transaction.direction] += transaction.amount
    print(f"user=contest-user as_of={args.as_of} inserted={inserted} "
          f"income_vnd={totals['in']} expense_vnd={totals['out']} "
          f"total_history={len(store.transactions('contest-user'))}")


if __name__ == "__main__":
    main()
