"""Stable transaction entity used by the API and model boundary."""
from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class Transaction:
    id: str
    user_id: str
    amount: int
    direction: str
    occurred_at: datetime
    source: str
    parse_confidence: float


