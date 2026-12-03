"""Demo API. Authenticated durable adapters are the next delivery milestone."""
from datetime import datetime, timezone
import os
from pathlib import Path
from typing import Literal
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from pydantic import ValidationError

from .dashboard import canonical_question, configured_planner, interpret_prompt, validate_plan
from .dashboard_design import configured_designer
from .prompt_analysis import configured_analyst
from .config import load_local_env
from .application import FinPathService, TransactionNotFound
from .ml import GoalContext, ModelUnavailable, UnconfiguredModelClient
from .ml_adapter import configured_model_client
from .report_view import configured_copywriter
from .store import IdempotencyConflict, SQLiteStore
from .medallion import UnsupportedGoldMetric, ensure_default_definitions, refresh_gold, save_definition

load_local_env()
app = FastAPI(title="FinPath API", version="0.1.0")
store = SQLiteStore(os.getenv("FINPATH_DB_PATH", str(Path(__file__).resolve().parent.parent / "data" / "finpath.db")))
ensure_default_definitions(store)
model_client = configured_model_client()


def service() -> FinPathService:
    return FinPathService(store, model_client, configured_copywriter())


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
    owner_id: str = Field(default="demo-admin", min_length=1, max_length=80)


class ConfirmInput(BaseModel):
    draft_id: str
    plan: dict
    owner_id: str = Field(default="demo-admin", min_length=1, max_length=80)


def aware(value: datetime) -> datetime:
    if value.tzinfo is None:
        raise HTTPException(422, "occurred_at requires timezone")
    return value.astimezone(timezone.utc)


@app.post("/v1/demo/users/{user_id}/transactions")
def ingest(user_id: str, data: TransactionInput):
    occurred_at = aware(data.occurred_at)
    try:
        tx_id, duplicate = service().ingest(user_id, data.amount, data.direction, occurred_at,
                                           data.source, data.parse_confidence, data.idempotency_key)
    except IdempotencyConflict as exc:
        raise HTTPException(409, str(exc)) from exc
    return {"id": tx_id, "duplicate": duplicate}


@app.get("/v1/demo/users/{user_id}/transactions")
def transaction_history(user_id: str):
    return [{"id": tx.id, "amount": tx.amount, "direction": tx.direction,
             "occurred_at": tx.occurred_at.isoformat(), "source": tx.source,
             "parse_confidence": tx.parse_confidence}
            for tx in store.transactions(user_id)]


@app.put("/v1/demo/users/{user_id}/goal")
def save_goal(user_id: str, goal: GoalContext):
    store.save_goal(user_id, goal)
    return goal


@app.get("/v1/demo/users/{user_id}/goal")
def get_goal(user_id: str):
    goal = store.goal(user_id)
    if goal is None:
        raise HTTPException(404, "goal not found")
    return goal


@app.get("/v1/demo/users/{user_id}/transactions/{transaction_id}/report")
def actual_report(user_id: str, transaction_id: str, tone: Literal["neutral", "warm", "concise"] = "neutral"):
    try:
        return service().actual_report(user_id, transaction_id, tone)
    except TransactionNotFound as exc:
        raise HTTPException(404, "transaction not found") from exc
    except ModelUnavailable as exc:
        raise HTTPException(503, "ML model adapter unavailable") from exc
    except (ValueError, ValidationError) as exc:
        raise HTTPException(502, "ML model response failed contract validation") from exc


@app.post("/v1/demo/users/{user_id}/scenarios/evaluate")
def scenario(user_id: str, data: ScenarioInput, tone: Literal["neutral", "warm", "concise"] = "neutral"):
    try:
        return service().hypothetical_report(user_id, data.amount, data.direction, aware(data.occurred_at), data.goal, tone)
    except ModelUnavailable as exc:
        raise HTTPException(503, "ML model adapter unavailable") from exc
    except (ValueError, ValidationError) as exc:
        raise HTTPException(502, "ML model response failed contract validation") from exc


@app.post("/v1/demo/admin/dashboard/drafts")
def draft(data: PromptInput):
    try:
        result = interpret_prompt(data.prompt, configured_planner(), configured_designer(), configured_analyst())
    except (ValueError, KeyError) as exc:
        raise HTTPException(422, "dashboard plan could not be validated") from exc
    except (TimeoutError, OSError) as exc:
        raise HTTPException(503, "dashboard planner unavailable") from exc
    if result["status"] != "draft":
        return result
    draft_id = str(uuid4())
    store.save_draft(draft_id, data.owner_id, result["plan"])
    return {"draft_id": draft_id, "status": "draft", **result["plan"],
            "interpretation": result["interpretation"], "prompt_version": result["prompt_version"],
            "knowledge_version": result["knowledge_version"],
            "design_version": result["design_version"],
            "analysis_version": result["analysis_version"]}


@app.post("/v1/demo/admin/dashboard/confirm")
def confirm(data: ConfirmInput):
    if store.draft(data.draft_id, data.owner_id) is None:
        raise HTTPException(404, "draft not found")
    try:
        plan = validate_plan(data.plan)
        plan["question"] = canonical_question(plan)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    try:
        definition = save_definition(store, data.owner_id, plan)
        snapshot = refresh_gold(store, definition["id"])
    except UnsupportedGoldMetric as exc:
        raise HTTPException(422, str(exc)) from exc
    except TimeoutError as exc:
        raise HTTPException(503, "Gold refresh timed out") from exc
    return {"definition": definition, "snapshot": snapshot}


@app.get("/v1/demo/admin/dashboard/{definition_id}")
def saved_dashboard(definition_id: str, owner_id: str = "demo-admin"):
    with store._connect() as db:
        row = db.execute("SELECT owner_id FROM gold_definitions WHERE id=?", (definition_id,)).fetchone()
    if row is None or row["owner_id"] != owner_id:
        raise HTTPException(404, "dashboard not found")
    try:
        return refresh_gold(store, definition_id)
    except TimeoutError as exc:
        raise HTTPException(503, "Gold refresh timed out") from exc


@app.get("/v1/demo/admin/dashboards/default")
def default_dashboards():
    return [refresh_gold(store, definition_id) for definition_id in ensure_default_definitions(store)]


@app.get("/health/live", include_in_schema=False)
def health_live():
    return {"status": "ok"}


@app.get("/health/ready", include_in_schema=False)
def health_ready():
    if isinstance(model_client, UnconfiguredModelClient):
        raise HTTPException(503, "ML model adapter is not configured")
    return {"status": "ready", "ml": type(model_client).__name__}
