from __future__ import annotations

from pathlib import Path
from urllib.request import urlretrieve

import pandas as pd

CUSTOMERS_URL = (
    "https://huggingface.co/datasets/luisdavidtrejosrojas/cofinfad/"
    "resolve/main/customer_data.csv"
)
TRANSACTIONS_URL = (
    "https://huggingface.co/datasets/luisdavidtrejosrojas/cofinfad/"
    "resolve/main/transactions_data.csv"
)

CUSTOMER_FILE = "customer_data.csv"
TRANSACTION_FILE = "transactions_data.csv"
REQUIRED_TRANSACTION_COLUMNS = {"customer_id", "date", "amount", "type"}

# Transfer has no direction in the public schema. Keep it unknown until the audit
# proves a safe mapping. Never silently treat it as an outflow.
TYPE_TO_DIRECTION = {
    "Deposit": "in",
    "Withdrawal": "out",
    "Payment": "out",
    "Transfer": "unknown",
}


def _download(url: str, destination: Path) -> Path:
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_suffix(destination.suffix + ".part")
    urlretrieve(url, temporary)
    temporary.replace(destination)
    return destination


def ensure_cofinfad(raw_dir: str | Path, force: bool = False) -> dict[str, Path]:
    raw_dir = Path(raw_dir)
    files = {
        "customers": raw_dir / CUSTOMER_FILE,
        "transactions": raw_dir / TRANSACTION_FILE,
    }
    urls = {"customers": CUSTOMERS_URL, "transactions": TRANSACTIONS_URL}
    for name, path in files.items():
        if force or not path.exists():
            _download(urls[name], path)
    return files


def iter_transactions(path: str | Path, chunksize: int = 250_000):
    for chunk in pd.read_csv(
        path,
        dtype={"customer_id": "int64", "amount": "float64", "type": "string"},
        chunksize=chunksize,
    ):
        missing = REQUIRED_TRANSACTION_COLUMNS.difference(chunk.columns)
        if missing:
            raise ValueError(f"Missing transaction columns: {sorted(missing)}")
        chunk["date"] = pd.to_datetime(chunk["date"], errors="coerce")
        yield chunk


def load_user_transactions(path: str | Path, customer_ids: set[int]) -> pd.DataFrame:
    selected: list[pd.DataFrame] = []
    for chunk in iter_transactions(path):
        match = chunk[chunk["customer_id"].isin(customer_ids)]
        if not match.empty:
            selected.append(match)
    if not selected:
        return pd.DataFrame(columns=["customer_id", "date", "amount", "type"])
    frame = pd.concat(selected, ignore_index=True)
    frame["direction"] = frame["type"].map(TYPE_TO_DIRECTION).fillna("unknown")
    return frame.sort_values(["customer_id", "date"], kind="stable").reset_index(drop=True)

