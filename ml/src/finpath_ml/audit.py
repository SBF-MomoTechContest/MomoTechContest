from __future__ import annotations

import json
from collections import Counter
from dataclasses import asdict, dataclass
from pathlib import Path

import numpy as np
import pandas as pd

from .config import Paths, find_ml_root
from .data import TYPE_TO_DIRECTION, ensure_cofinfad, iter_transactions


@dataclass(frozen=True)
class AuditSummary:
    rows: int
    users: int
    date_min: str | None
    date_max: str | None
    missing_customer_id: int
    missing_date: int
    missing_amount: int
    missing_type: int
    non_positive_amount: int
    duplicate_like_rows: int
    unknown_type_rows: int
    direction_coverage: float
    eligible_users_100_300_span300: int
    eligible_users_150_300_span300: int
    suspicious_users_over_1000: int
    type_counts: dict[str, int]


def _merge_user_stats(current: pd.DataFrame | None, chunk: pd.DataFrame) -> pd.DataFrame:
    grouped = chunk.groupby("customer_id", dropna=True).agg(
        transaction_count=("customer_id", "size"),
        date_min=("date", "min"),
        date_max=("date", "max"),
    )
    if current is None:
        return grouped
    joined = current.join(grouped, how="outer", lsuffix="_old", rsuffix="_new")
    result = pd.DataFrame(index=joined.index)
    result["transaction_count"] = joined["transaction_count_old"].fillna(0) + joined["transaction_count_new"].fillna(0)
    result["date_min"] = joined[["date_min_old", "date_min_new"]].min(axis=1)
    result["date_max"] = joined[["date_max_old", "date_max_new"]].max(axis=1)
    return result


def audit_transactions(path: str | Path, chunksize: int = 250_000) -> tuple[AuditSummary, pd.DataFrame]:
    counters: Counter = Counter()
    types: Counter = Counter()
    user_stats: pd.DataFrame | None = None
    row_hashes: list[np.ndarray] = []
    date_min = None
    date_max = None

    for chunk in iter_transactions(path, chunksize=chunksize):
        counters["rows"] += len(chunk)
        counters["missing_customer_id"] += int(chunk["customer_id"].isna().sum())
        counters["missing_date"] += int(chunk["date"].isna().sum())
        counters["missing_amount"] += int(chunk["amount"].isna().sum())
        counters["missing_type"] += int(chunk["type"].isna().sum())
        counters["non_positive_amount"] += int((chunk["amount"] <= 0).fillna(False).sum())
        types.update(chunk["type"].fillna("<MISSING>").astype(str).tolist())
        row_hashes.append(pd.util.hash_pandas_object(chunk, index=False).to_numpy(dtype="uint64"))
        user_stats = _merge_user_stats(user_stats, chunk)

        valid_dates = chunk["date"].dropna()
        if not valid_dates.empty:
            chunk_min, chunk_max = valid_dates.min(), valid_dates.max()
            date_min = chunk_min if date_min is None else min(date_min, chunk_min)
            date_max = chunk_max if date_max is None else max(date_max, chunk_max)

    if user_stats is None:
        raise ValueError("Transaction file is empty")

    hashes = np.concatenate(row_hashes)
    # There is no transaction id or intraday timestamp. Equal rows can be real
    # repeated events, so report them as duplicate-like and do not drop them.
    duplicate_like_rows = int(len(hashes) - len(np.unique(hashes)))
    user_stats["observed_days"] = (user_stats["date_max"] - user_stats["date_min"]).dt.days
    user_stats = user_stats.reset_index()
    eligible_100 = user_stats.query("100 <= transaction_count <= 300 and observed_days >= 300")
    eligible_150 = user_stats.query("150 <= transaction_count <= 300 and observed_days >= 300")

    known_types = set(TYPE_TO_DIRECTION)
    unknown_type_rows = sum(count for name, count in types.items() if name not in known_types)
    definite_rows = sum(types[name] for name, direction in TYPE_TO_DIRECTION.items() if direction in {"in", "out"})
    direction_coverage = definite_rows / counters["rows"] if counters["rows"] else 0.0

    summary = AuditSummary(
        rows=counters["rows"],
        users=len(user_stats),
        date_min=date_min.date().isoformat() if date_min is not None else None,
        date_max=date_max.date().isoformat() if date_max is not None else None,
        missing_customer_id=counters["missing_customer_id"],
        missing_date=counters["missing_date"],
        missing_amount=counters["missing_amount"],
        missing_type=counters["missing_type"],
        non_positive_amount=counters["non_positive_amount"],
        duplicate_like_rows=duplicate_like_rows,
        unknown_type_rows=unknown_type_rows,
        direction_coverage=round(direction_coverage, 6),
        eligible_users_100_300_span300=len(eligible_100),
        eligible_users_150_300_span300=len(eligible_150),
        suspicious_users_over_1000=int((user_stats["transaction_count"] > 1000).sum()),
        type_counts=dict(sorted(types.items())),
    )
    return summary, user_stats.sort_values("transaction_count", ascending=False).reset_index(drop=True)


def save_audit(summary: AuditSummary, user_stats: pd.DataFrame, artifacts_dir: str | Path) -> None:
    artifacts_dir = Path(artifacts_dir)
    artifacts_dir.mkdir(parents=True, exist_ok=True)
    (artifacts_dir / "cofinfad_audit.json").write_text(
        json.dumps(asdict(summary), ensure_ascii=False, indent=2), encoding="utf-8"
    )
    user_stats.to_csv(artifacts_dir / "cofinfad_user_stats.csv", index=False)
    eligible = user_stats.query("100 <= transaction_count <= 300 and observed_days >= 300")
    eligible.to_csv(artifacts_dir / "cofinfad_eligible_users.csv", index=False)


def main() -> None:
    paths = Paths.from_ml_root(find_ml_root())
    paths.create()
    files = ensure_cofinfad(paths.raw)
    summary, user_stats = audit_transactions(files["transactions"])
    save_audit(summary, user_stats, paths.artifacts / "v0_data_audit")
    print(json.dumps(asdict(summary), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

