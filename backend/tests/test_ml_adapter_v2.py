from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

pytest.importorskip("finpath_ml")

from finpath.ml import ModelRequest, ModelTransaction
from finpath.ml_adapter import LocalArtifactModelClient
from finpath.report_view import report_frame
from finpath import api
from finpath.auth import Identity, current_identity
from finpath.domain import Transaction
from finpath.store import SQLiteStore
from fastapi.testclient import TestClient


REPOSITORY = Path(__file__).resolve().parents[2]
BEHAVIOR = REPOSITORY / "ml/artifacts/v1_behavior_direction/final_conformal_bundle.joblib"
FORECAST = REPOSITORY / "ml/artifacts/v2_forecast/forecast_bundle.joblib"


@pytest.fixture(autouse=True)
def authenticated_model_user():
    api.app.dependency_overrides[current_identity] = lambda: Identity(sub="ml-user", role="user")
    yield
    api.app.dependency_overrides.pop(current_identity, None)


@pytest.mark.skipif(
    not BEHAVIOR.is_file() or not FORECAST.is_file(),
    reason="local trained artifacts are not available",
)
def test_local_artifact_adapter_returns_v2_report_under_latency_budget():
    cutoff = datetime(2023, 12, 15, 12, tzinfo=timezone(timedelta(hours=7)))
    history = []
    for index in range(45):
        direction = "in" if index % 7 == 0 else "out"
        history.append(
            ModelTransaction(
                id=f"history-{index}",
                amount=1_000_000 + (index % 9) * 250_000,
                direction=direction,
                occurred_at=cutoff - timedelta(days=90 - index * 2),
                source="integration-test",
                parse_confidence=1.0,
            )
        )
    candidate = ModelTransaction(
        id="candidate",
        amount=3_000_000,
        direction="out",
        occurred_at=cutoff,
        source="integration-test",
        parse_confidence=0.99,
    )
    request = ModelRequest(
        request_id=candidate.id,
        kind="actual",
        candidate=candidate,
        history=history,
    )
    result = LocalArtifactModelClient(BEHAVIOR, FORECAST).analyze(request)

    assert result.schema_version == "2.0"
    assert result.status == "ready"
    assert result.behavior is not None
    assert result.impact is not None
    assert result.alert_decision is not None
    assert result.affected_days_range is None
    assert result.recovery_weeks_range is None
    assert result.monthly_goal_capacity_before is None
    assert result.latency_ms is not None and result.latency_ms < 2_000

    frame = report_frame(request, result)
    assert [section["id"] for section in frame["sections"]] == [
        "unusual",
        "impact",
        "action",
    ]
    assert frame["lineage"]["policy_version"] == "impact-policy-v1"
    assert frame["sections"][1]["facts"]["spending_load_share"]["day_7"] >= 0


@pytest.mark.skipif(
    not BEHAVIOR.is_file() or not FORECAST.is_file(),
    reason="local trained artifacts are not available",
)
def test_hypothetical_never_delivers_alert():
    cutoff = datetime(2023, 12, 15, 12, tzinfo=timezone.utc)
    history = [
        ModelTransaction(
            id=f"history-{index}",
            amount=1_000_000 + index * 10_000,
            direction="out" if index % 5 else "in",
            occurred_at=cutoff - timedelta(days=90 - index * 2),
            source="integration-test",
            parse_confidence=1.0,
        )
        for index in range(45)
    ]
    candidate = ModelTransaction(
        id="scenario",
        amount=100_000_000,
        direction="out",
        occurred_at=cutoff,
        source="hypothetical",
        parse_confidence=1.0,
    )
    result = LocalArtifactModelClient(BEHAVIOR, FORECAST).analyze(
        ModelRequest(
            request_id=candidate.id,
            kind="hypothetical",
            candidate=candidate,
            history=history,
        )
    )
    assert result.alert_decision is not None
    assert result.alert_decision.should_alert is False
    assert result.alert_decision.delivery == "report_only"


@pytest.mark.skipif(
    not BEHAVIOR.is_file() or not FORECAST.is_file(),
    reason="local trained artifacts are not available",
)
def test_report_endpoint_runs_real_ml_adapter(monkeypatch, tmp_path):
    cutoff = datetime(2023, 12, 15, 12, tzinfo=timezone.utc)
    store = SQLiteStore(str(tmp_path / "ml-api.db"))
    for index in range(45):
        tx = Transaction(
            id=f"history-{index}",
            user_id="ml-user",
            amount=1_000_000 + (index % 9) * 250_000,
            direction="in" if index % 7 == 0 else "out",
            occurred_at=cutoff - timedelta(days=90 - index * 2),
            source="integration-test",
            parse_confidence=1.0,
        )
        store.ingest(tx, tx.id)
    candidate = Transaction(
        id="candidate",
        user_id="ml-user",
        amount=3_000_000,
        direction="out",
        occurred_at=cutoff,
        source="integration-test",
        parse_confidence=0.99,
    )
    store.ingest(candidate, candidate.id)
    monkeypatch.setattr(api, "store", store)
    monkeypatch.setattr(api, "model_client", LocalArtifactModelClient(BEHAVIOR, FORECAST))
    monkeypatch.setattr(api, "configured_copywriter", lambda: None)

    response = TestClient(api.app).get(
        "/v1/demo/users/ml-user/transactions/candidate/report"
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["frame_version"] == "1.0"
    assert [section["id"] for section in payload["sections"]] == [
        "unusual",
        "impact",
        "action",
    ]
    assert payload["lineage"]["model_version"] == "finpath-ml-v3"
    with store._connect() as db:
        projected = db.execute("SELECT impact_score FROM silver_reports WHERE report_id='candidate'").fetchone()
    assert projected is not None and 0 <= projected["impact_score"] <= 1
