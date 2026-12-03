"""Bounded demo import from the COFINFAD transactions CSV; no ML code dependency."""
import argparse
import csv
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path

from .application import FinPathService
from .ml import UnconfiguredModelClient
from .store import SQLiteStore

TYPE_DIRECTION = {"Deposit": "in", "Withdrawal": "out", "Payment": "out"}
DEFAULT_CSV = Path(__file__).resolve().parents[2] / "ml" / "data" / "raw" / "transactions_data.csv"


def import_customer(csv_path: Path, store: SQLiteStore, customer_id: str, limit: int = 100) -> dict:
    """Import one public demo customer's known-direction events, idempotently."""
    if not 1 <= limit <= 500:
        raise ValueError("limit must be 1..500")
    service = FinPathService(store, UnconfiguredModelClient())
    user_id = f"cofinfad-demo-{customer_id}"
    summary = {"user_id": user_id, "scanned": 0, "imported": 0, "duplicates": 0,
               "unknown_direction": 0, "invalid": 0, "currency": "dataset_native_unspecified"}
    with csv_path.open(newline="", encoding="utf-8-sig") as source:
        reader = csv.DictReader(source)
        if not {"customer_id", "date", "amount", "type"}.issubset(reader.fieldnames or []):
            raise ValueError("COFINFAD transaction columns missing")
        for row_no, row in enumerate(reader, 2):
            if row["customer_id"] != customer_id:
                continue
            summary["scanned"] += 1
            direction = TYPE_DIRECTION.get(row["type"])
            if direction is None:
                summary["unknown_direction"] += 1
                continue
            try:
                raw_amount = Decimal(row["amount"])
                if not raw_amount.is_finite() or raw_amount <= 0 or raw_amount != raw_amount.to_integral_value():
                    raise ValueError("invalid amount")
                occurred_at = datetime.fromisoformat(row["date"]).replace(tzinfo=timezone.utc)
            except (InvalidOperation, ValueError):
                summary["invalid"] += 1
                continue
            _, duplicate = service.ingest(user_id, int(raw_amount), direction, occurred_at,
                                          "cofinfad-demo", 1.0, f"cofinfad-row-{row_no}")
            summary["duplicates" if duplicate else "imported"] += 1
            if summary["imported"] + summary["duplicates"] >= limit:
                break
    return summary


def main():
    parser = argparse.ArgumentParser(description="Import one COFINFAD customer into local demo storage")
    parser.add_argument("--customer-id", required=True)
    parser.add_argument("--csv", type=Path, default=DEFAULT_CSV)
    parser.add_argument("--db", type=Path, default=Path(__file__).resolve().parent.parent / "data" / "finpath.db")
    parser.add_argument("--limit", type=int, default=100)
    args = parser.parse_args()
    print(import_customer(args.csv, SQLiteStore(str(args.db)), args.customer_id, args.limit))


if __name__ == "__main__":
    main()
