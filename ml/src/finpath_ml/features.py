from __future__ import annotations

import numpy as np
import pandas as pd

from .data import TYPE_TO_DIRECTION


def add_event_features(transactions: pd.DataFrame) -> pd.DataFrame:
    """Create past-observable features; callers must preserve temporal splits."""
    frame = transactions.copy()
    frame["date"] = pd.to_datetime(frame["date"], errors="raise")
    frame = frame.sort_values(["customer_id", "date"], kind="stable").reset_index(drop=True)
    if "direction" not in frame:
        if "type" not in frame:
            raise ValueError("Transactions require either direction or type")
        frame["direction"] = frame["type"].map(TYPE_TO_DIRECTION).fillna("unknown")
    else:
        frame["direction"] = frame["direction"].astype("string").fillna("unknown")
    if "type" not in frame:
        # Keep the historical feature builder usable for the production API,
        # whose contract intentionally exposes direction but not merchant type.
        frame["type"] = frame["direction"]
    frame["log_amount"] = np.log1p(frame["amount"].clip(lower=0))
    frame["days_since_previous"] = frame.groupby("customer_id")["date"].diff().dt.days
    frame["day_of_week"] = frame["date"].dt.dayofweek
    frame["day_of_month"] = frame["date"].dt.day
    frame["is_weekend"] = frame["day_of_week"].ge(5).astype("int8")
    return frame


def expanding_amount_percentile(transactions: pd.DataFrame, min_history: int = 20) -> pd.Series:
    """Leakage-safe percentile of each amount against the same user's prior events."""
    result = pd.Series(np.nan, index=transactions.index, dtype="float64")
    for _, group in transactions.groupby("customer_id", sort=False):
        history: list[float] = []
        for index, amount in zip(group.index, group["amount"], strict=True):
            if len(history) >= min_history:
                values = np.asarray(history)
                result.loc[index] = float((values <= amount).mean() * 100)
            history.append(float(amount))
    return result

