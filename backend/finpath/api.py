"""Contest API backed by authenticated SQLite demo accounts."""
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
from typing import Literal
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from pydantic import ValidationError

from .dashboard import canonical_question, configured_planner, interpret_prompt, validate_plan
from .auth import Identity, current_identity, login, require_admin, require_user
from .dashboard_design import configured_designer
from .prompt_analysis import configured_analyst
from .config import load_local_env
from .application import FinPathService, TransactionNotFound
from .ml import GoalContext, ModelUnavailable, UnconfiguredModelClient
from .ml_adapter import configured_model_client
from .report_view import configured_copywriter
from .store import IdempotencyConflict, SQLiteStore
from .postgres_store import PostgresStore
from .medallion import UnsupportedGoldMetric, ensure_default_definitions, refresh_gold, save_definition

load_local_env()
app = FastAPI(title="FinPath API", version="0.1.0")
allowed_origins = [origin.strip() for origin in os.getenv("FINPATH_CORS_ORIGINS", "").split(",") if origin.strip()]
if allowed_origins:
    if any(not origin.startswith("https://") or "*" in origin or "/" in origin[8:] for origin in allowed_origins):
        raise RuntimeError("FINPATH_CORS_ORIGINS must contain exact HTTPS origins")
    app.add_middleware(CORSMiddleware, allow_origins=allowed_origins, allow_methods=["GET", "POST", "PUT", "DELETE"],
                       allow_headers=["Authorization", "Content-Type"], allow_credentials=False)
database_url = os.getenv("FINPATH_DATABASE_URL")
store = (PostgresStore(database_url) if database_url else
         SQLiteStore(os.getenv("FINPATH_DB_PATH", str(Path(__file__).resolve().parent.parent / "data" / "finpath.db"))))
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
    model_config = ConfigDict(extra="forbid")
    prompt: str = Field(min_length=5, max_length=500)
    metric_choice: Literal["impact_score", "anomaly_level", "recovery_days", "high_impact_rate_by_group", "high_anomaly_rate_by_group"] | None = None
    owner_id: str = Field(default="demo-admin", min_length=1, max_length=80)


class ConfirmInput(BaseModel):
    draft_id: str
    plan: dict
    owner_id: str = Field(default="demo-admin", min_length=1, max_length=80)


class LoginInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: Literal["user", "admin"]
    identifier: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=1, max_length=200)


@app.get("/health")
def health():
    return {"status": "ok", "message": "FinPath API"}


@app.post("/auth/login")
def auth_login(data: LoginInput, request: Request):
    return login(data.role, data.identifier, data.password, request.client.host if request.client else "local")


def aware(value: datetime) -> datetime:
    if value.tzinfo is None:
        raise HTTPException(422, "occurred_at requires timezone")
    return value.astimezone(timezone.utc)


@app.post("/v1/demo/users/{user_id}/transactions")
def ingest(user_id: str, data: TransactionInput, identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    occurred_at = aware(data.occurred_at)
    if data.source == "manual_cash":
        if data.parse_confidence != 1:
            raise HTTPException(422, "manual cash requires confirmed input")
        if occurred_at > datetime.now(timezone.utc) + timedelta(minutes=1):
            raise HTTPException(422, "cash transaction cannot be in the future")
    try:
        tx_id, duplicate = service().ingest(user_id, data.amount, data.direction, occurred_at,
                                           data.source, data.parse_confidence, data.idempotency_key)
    except IdempotencyConflict as exc:
        raise HTTPException(409, str(exc)) from exc
    return {"id": tx_id, "duplicate": duplicate}


@app.get("/v1/demo/users/{user_id}/transactions")
def transaction_history(user_id: str, identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    return [{"id": tx.id, "amount": tx.amount, "direction": tx.direction,
             "occurred_at": tx.occurred_at.isoformat(), "source": tx.source,
             "parse_confidence": tx.parse_confidence}
            for tx in store.transactions(user_id)]


@app.put("/v1/demo/users/{user_id}/goal")
def save_goal(user_id: str, goal: GoalContext, identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    store.save_goal(user_id, goal)
    return goal


@app.post("/v1/demo/users/{user_id}/goal")
def create_goal(user_id: str, goal: GoalContext, identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    if not store.create_goal(user_id, goal):
        raise HTTPException(409, {"code": "GOAL_LIMIT_REACHED", "message": "Hiện chỉ hỗ trợ một mục tiêu."})
    return goal


@app.delete("/v1/demo/users/{user_id}/goal", status_code=204)
def delete_goal(user_id: str, identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    store.delete_goal(user_id)


@app.get("/v1/demo/users/{user_id}/goal")
def get_goal(user_id: str, identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    goal = store.goal(user_id)
    if goal is None:
        raise HTTPException(404, "goal not found")
    return goal


@app.delete("/v1/demo/users/{user_id}/data", status_code=204)
def delete_user_data(user_id: str, identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    store.delete_user_data(user_id)


@app.get("/v1/demo/users/{user_id}/transactions/{transaction_id}/report")
def actual_report(user_id: str, transaction_id: str, tone: Literal["neutral", "warm", "concise"] = "neutral", identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    try:
        return service().actual_report(user_id, transaction_id, tone)
    except TransactionNotFound as exc:
        raise HTTPException(404, "transaction not found") from exc
    except ModelUnavailable as exc:
        raise HTTPException(503, "ML model adapter unavailable") from exc
    except (ValueError, ValidationError) as exc:
        raise HTTPException(502, "ML model response failed contract validation") from exc


@app.post("/v1/demo/users/{user_id}/scenarios/evaluate")
def scenario(user_id: str, data: ScenarioInput, tone: Literal["neutral", "warm", "concise"] = "neutral", identity: Identity = Depends(current_identity)):
    require_user(user_id, identity)
    try:
        return service().hypothetical_report(user_id, data.amount, data.direction, aware(data.occurred_at), data.goal, tone)
    except ModelUnavailable as exc:
        raise HTTPException(503, "ML model adapter unavailable") from exc
    except (ValueError, ValidationError) as exc:
        raise HTTPException(502, "ML model response failed contract validation") from exc


@app.post("/v1/demo/admin/dashboard/drafts")
def draft(data: PromptInput, identity: Identity = Depends(current_identity)):
    require_admin(identity)
    data.owner_id = identity.sub
    try:
        result = interpret_prompt(data.prompt, configured_planner(), configured_designer(), configured_analyst(), data.metric_choice)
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
def confirm(data: ConfirmInput, identity: Identity = Depends(current_identity)):
    require_admin(identity)
    data.owner_id = identity.sub
    saved_plan = store.draft(data.draft_id, data.owner_id)
    if saved_plan is None:
        raise HTTPException(404, "draft not found")
    try:
        plan = validate_plan(data.plan)
        plan["question"] = canonical_question(plan)
        if plan != saved_plan:
            raise HTTPException(409, "draft changed; create a new draft")
    except HTTPException:
        raise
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
def saved_dashboard(definition_id: str, owner_id: str = "demo-admin", identity: Identity = Depends(current_identity)):
    require_admin(identity)
    owner_id = identity.sub
    with store._connect() as db:
        row = db.execute("SELECT owner_id FROM gold_definitions WHERE id=?", (definition_id,)).fetchone()
    if row is None or row["owner_id"] != owner_id:
        raise HTTPException(404, "dashboard not found")
    try:
        return refresh_gold(store, definition_id)
    except TimeoutError as exc:
        raise HTTPException(503, "Gold refresh timed out") from exc


@app.get("/v1/demo/admin/dashboards/default")
def default_dashboards(identity: Identity = Depends(current_identity)):
    require_admin(identity)
    return [refresh_gold(store, definition_id) for definition_id in ensure_default_definitions(store)]


@app.get("/v1/demo/admin/dashboards")
def list_dashboards(identity: Identity = Depends(current_identity)):
    require_admin(identity)
    with store._connect() as db:
        rows = db.execute("SELECT id,kind,plan_json,created_at FROM gold_definitions WHERE owner_id=? ORDER BY created_at DESC",
                          (identity.sub,)).fetchall()
    import json
    result = []
    for row in rows:
        plan = json.loads(row["plan_json"])
        plan["question"] = canonical_question(plan)
        result.append({"id": row["id"], "kind": row["kind"], "plan": plan,
                       "created_at": row["created_at"]})
    return result
