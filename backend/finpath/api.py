"""Demo API. Authenticated durable adapters are the next delivery milestone."""
from datetime import datetime, timezone
from typing import Literal
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from pydantic import ValidationError

from .dashboard import CATALOG, configured_planner, build_spec, validate_plan
from .domain import Transaction
from .ml import GoalContext, ModelUnavailable, UnconfiguredModelClient, build_request, validated_result
from .report_view import configured_copywriter, report_frame

app = FastAPI(title="FinPath API", version="0.1.0")
_transactions: dict[str, list[Transaction]] = {}
_keys: dict[tuple[str, str], tuple[str, tuple]] = {}
_drafts: dict[str, dict] = {}
_goals: dict[str, GoalContext] = {}
model_client = UnconfiguredModelClient()


class TransactionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    amount: int = Field(gt=0, le=1_000_000_000)
    direction: str = Field(pattern="^(in|out)$")
    occurred_at: datetime
    source: str = Field(min_length=1, max_length=80)
    parse_confidence: float = Field(ge=0, le=1)
    idempotency_key: str = Field(min_length=1, max_length=128)


class ScenarioInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    amount: int = Field(gt=0, le=1_000_000_000)
    direction: str = Field(pattern="^(in|out)$")
    occurred_at: datetime
    goal: GoalContext | None = None


class PromptInput(BaseModel):
    prompt: str = Field(min_length=5, max_length=500)


class ConfirmInput(BaseModel):
    draft_id: str
    plan: dict


def aware(value: datetime) -> datetime:
    if value.tzinfo is None:
        raise HTTPException(422, "occurred_at requires timezone")
    return value.astimezone(timezone.utc)


@app.post("/v1/demo/users/{user_id}/transactions")
def ingest(user_id: str, data: TransactionInput):
    key = (user_id, data.idempotency_key)
    occurred_at = aware(data.occurred_at)
    fingerprint = (data.amount, data.direction, occurred_at, data.source, data.parse_confidence)
    if key in _keys:
        existing_id, existing_fingerprint = _keys[key]
        if fingerprint != existing_fingerprint:
            raise HTTPException(409, "idempotency key reused with different transaction")
        return {"id": existing_id, "duplicate": True}
    tx = Transaction(str(uuid4()), user_id, data.amount, data.direction, occurred_at, data.source, data.parse_confidence)
    _transactions.setdefault(user_id, []).append(tx)
    _keys[key] = (tx.id, fingerprint)
    return {"id": tx.id, "duplicate": False}


@app.get("/v1/demo/users/{user_id}/transactions")
def transaction_history(user_id: str):
    return [{"id": tx.id, "amount": tx.amount, "direction": tx.direction,
             "occurred_at": tx.occurred_at.isoformat(), "source": tx.source,
             "parse_confidence": tx.parse_confidence}
            for tx in sorted(_transactions.get(user_id, []), key=lambda tx: tx.occurred_at, reverse=True)]


@app.put("/v1/demo/users/{user_id}/goal")
def save_goal(user_id: str, goal: GoalContext):
    _goals[user_id] = goal
    return goal


@app.get("/v1/demo/users/{user_id}/goal")
def get_goal(user_id: str):
    if user_id not in _goals:
        raise HTTPException(404, "goal not found")
    return _goals[user_id]


@app.get("/v1/demo/users/{user_id}/transactions/{transaction_id}/report")
def actual_report(user_id: str, transaction_id: str, tone: Literal["neutral", "warm", "concise"] = "neutral"):
    history = _transactions.get(user_id, [])
    tx = next((t for t in history if t.id == transaction_id), None)
    if tx is None:
        raise HTTPException(404, "transaction not found")
    return analyze(build_request(history, tx, "actual", _goals.get(user_id)), tone)


@app.post("/v1/demo/users/{user_id}/scenarios/evaluate")
def scenario(user_id: str, data: ScenarioInput, tone: Literal["neutral", "warm", "concise"] = "neutral"):
    tx = Transaction(str(uuid4()), user_id, data.amount, data.direction, aware(data.occurred_at), "hypothetical", 1.0)
    return analyze(build_request(_transactions.get(user_id, []), tx, "hypothetical", data.goal or _goals.get(user_id)), tone)


def analyze(request, tone: Literal["neutral", "warm", "concise"]):
    try:
        result = validated_result(request, model_client)
        return report_frame(request, result, configured_copywriter(), tone)
    except ModelUnavailable as exc:
        raise HTTPException(503, "ML model adapter unavailable") from exc
    except (ValueError, ValidationError) as exc:
        raise HTTPException(502, "ML model response failed contract validation") from exc


@app.post("/v1/demo/admin/dashboard/drafts")
def draft(data: PromptInput):
    try:
        plan = configured_planner().plan(data.prompt, CATALOG)
    except (ValueError, KeyError, TimeoutError) as exc:
        raise HTTPException(422, "dashboard plan could not be validated") from exc
    if plan["status"] != "draft":
        return plan
    draft_id = str(uuid4())
    _drafts[draft_id] = plan
    return {"draft_id": draft_id, **plan}


@app.post("/v1/demo/admin/dashboard/confirm")
def confirm(data: ConfirmInput):
    if data.draft_id not in _drafts:
        raise HTTPException(404, "draft not found")
    try:
        plan = validate_plan(data.plan)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    # No aggregate adapter is wired yet. A real query must use a catalog template,
    # parameter binding, timeout and per-cell suppression before this can return data.
    return {"status": "awaiting_aggregate_adapter", "validated_plan": plan,
            "layout_preview": build_spec(plan, {"cohort_count": 0})}
