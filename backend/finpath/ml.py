"""Versioned ML boundary: another agent implements ModelClient."""
from datetime import datetime, timedelta
from typing import Literal, Protocol

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .domain import Transaction


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ModelTransaction(StrictModel):
    id: str
    amount: int = Field(gt=0)
    direction: Literal["in", "out"]
    occurred_at: datetime
    source: str
    parse_confidence: float = Field(ge=0, le=1)


class GoalContext(StrictModel):
    name: str = Field(min_length=1)
    target_amount: int = Field(gt=0)
    target_date: datetime
    opening_progress: int | None = Field(default=None, ge=0)


class ModelRequest(StrictModel):
    schema_version: Literal["1.0"] = "1.0"
    request_id: str
    kind: Literal["actual", "hypothetical"]
    candidate: ModelTransaction
    history: list[ModelTransaction]
    observation_window_days: int = 90
    goal: GoalContext | None = None

    @model_validator(mode="after")
    def isolated(self):
        if any(item.id == self.candidate.id or item.occurred_at >= self.candidate.occurred_at for item in self.history):
            raise ValueError("history must be strictly before candidate and exclude candidate")
        return self


class IntRange(StrictModel):
    low: int = Field(ge=0)
    high: int = Field(ge=0)

    @model_validator(mode="after")
    def ordered(self):
        if self.low > self.high:
            raise ValueError("range low exceeds high")
        return self


class ModelResponse(StrictModel):
    schema_version: Literal["1.0"]
    request_id: str
    model_version: str = Field(min_length=1)
    feature_version: str = Field(min_length=1)
    status: Literal["ready", "insufficient_data"]
    anomaly_level: Literal["low", "medium", "high"] | None = None
    personal_percentile: int | None = Field(default=None, ge=0, le=100)
    affected_days_range: IntRange | None = None
    recovery_weeks_range: IntRange | None = None
    monthly_goal_capacity_before: int | None = None
    monthly_goal_capacity_after: int | None = None
    goal_completion_days_range: IntRange | None = None
    data_window_days: int = Field(gt=0)
    observed_transaction_count: int = Field(ge=0)
    coverage_level: Literal["low", "medium", "high"]
    reason_codes: list[str]

    @model_validator(mode="after")
    def coherent(self):
        if self.status == "insufficient_data" and any((self.affected_days_range, self.recovery_weeks_range,
                                                        self.monthly_goal_capacity_before is not None,
                                                        self.monthly_goal_capacity_after is not None,
                                                        self.goal_completion_days_range)):
            raise ValueError("insufficient data cannot carry forecast values")
        return self


class ModelClient(Protocol):
    def analyze(self, request: ModelRequest) -> ModelResponse: ...


class ModelUnavailable(RuntimeError):
    pass


class UnconfiguredModelClient:
    def analyze(self, request: ModelRequest) -> ModelResponse:
        raise ModelUnavailable("ML adapter has not been configured")


def to_model(tx: Transaction) -> ModelTransaction:
    return ModelTransaction(id=tx.id, amount=tx.amount, direction=tx.direction,
                            occurred_at=tx.occurred_at, source=tx.source, parse_confidence=tx.parse_confidence)


def build_request(history: list[Transaction], candidate: Transaction, kind: Literal["actual", "hypothetical"],
                  goal: GoalContext | None = None) -> ModelRequest:
    prior = sorted((t for t in history if t.user_id == candidate.user_id and
                    candidate.occurred_at - timedelta(days=90) <= t.occurred_at < candidate.occurred_at),
                   key=lambda t: (t.occurred_at, t.id))
    return ModelRequest(request_id=candidate.id, kind=kind, candidate=to_model(candidate),
                        history=[to_model(t) for t in prior], goal=goal)


def validated_result(request: ModelRequest, client: ModelClient) -> ModelResponse:
    result = ModelResponse.model_validate(client.analyze(request))
    if (result.request_id != request.request_id or result.data_window_days != request.observation_window_days
            or result.observed_transaction_count != len(request.history)):
        raise ValueError("ML response does not match request")
    if request.goal is None and any((result.monthly_goal_capacity_before is not None,
                                     result.monthly_goal_capacity_after is not None, result.goal_completion_days_range)):
        raise ValueError("ML response includes goal output without goal input")
    if (request.goal is None or request.goal.opening_progress is None) and result.goal_completion_days_range:
        raise ValueError("goal completion requires opening progress")
    return result


def create_report(request: ModelRequest, client: ModelClient) -> dict:
    result = validated_result(request, client)
    return {"kind": request.kind, "label": "Kịch bản dự tính" if request.kind == "hypothetical" else None,
            **result.model_dump(mode="json"), "source_transaction_id": request.candidate.id,
            "scope_note": "Ước tính từ giao dịch quan sát được; có thể thiếu tài khoản hoặc tiền mặt.",
            "policy_version": "report-v1"}
