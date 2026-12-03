"""Use cases coordinate storage, ML and report presentation."""
from datetime import datetime
from typing import Literal
from uuid import uuid4

from .domain import Transaction
from .ml import GoalContext, ModelClient, build_request, validated_result
from .report_view import Copywriter, report_frame
from .store import Store


class TransactionNotFound(LookupError):
    pass


class FinPathService:
    def __init__(self, store: Store, model: ModelClient, copywriter: Copywriter | None = None):
        self.store, self.model, self.copywriter = store, model, copywriter

    def ingest(self, user_id: str, amount: int, direction: str, occurred_at: datetime,
               source: str, parse_confidence: float, key: str) -> tuple[str, bool]:
        tx = Transaction(str(uuid4()), user_id, amount, direction, occurred_at, source, parse_confidence)
        return self.store.ingest(tx, key)

    def actual_report(self, user_id: str, transaction_id: str,
                      tone: Literal["neutral", "warm", "concise"] = "neutral") -> dict:
        candidate = self.store.transaction(user_id, transaction_id)
        if candidate is None:
            raise TransactionNotFound(transaction_id)
        request = build_request(self.store.transactions(user_id), candidate, "actual", self.store.goal(user_id))
        return self._evaluate(request, tone, user_id)

    def hypothetical_report(self, user_id: str, amount: int, direction: str, occurred_at: datetime,
                            goal: GoalContext | None = None,
                            tone: Literal["neutral", "warm", "concise"] = "neutral") -> dict:
        candidate = Transaction(str(uuid4()), user_id, amount, direction, occurred_at, "hypothetical", 1.0)
        request = build_request(self.store.transactions(user_id), candidate, "hypothetical", goal or self.store.goal(user_id))
        return self._evaluate(request, tone, user_id)

    def _evaluate(self, request, tone, user_id):
        result = validated_result(request, self.model)
        if request.kind == "actual" and result.status == "ready":
            weeks = result.recovery_weeks_range
            anomaly_level = result.anomaly_level
            self.store.publish_report(
                report_id=request.candidate.id, user_id=user_id,
                occurred_at=request.candidate.occurred_at, amount=request.candidate.amount,
                recovery_days=round((weeks.low + weeks.high) * 7 / 2) if weeks else None,
                anomaly_level=anomaly_level, has_goal=request.goal is not None,
                model_version=result.model_version,
                impact_score=result.impact.score if result.impact else None)
        return report_frame(request, result, self.copywriter, tone)
