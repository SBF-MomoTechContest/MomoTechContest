from datetime import datetime, timezone

from fastapi.testclient import TestClient

from finpath import api
from finpath.auth import password_hash
from finpath.store import SQLiteStore


def test_auth_scopes_user_admin_and_goal_limit(monkeypatch, tmp_path):
    monkeypatch.setattr(api, "store", SQLiteStore(str(tmp_path / "auth.db")))
    monkeypatch.setenv("FINPATH_AUTH_SECRET", "test-only-secret-with-at-least-32-characters")
    monkeypatch.setenv("FINPATH_USER_IDENTIFIER", "0900000000")
    monkeypatch.setenv("FINPATH_USER_PASSWORD_HASH", password_hash("user-test-password"))
    monkeypatch.setenv("FINPATH_ADMIN_IDENTIFIER", "admin@example.test")
    monkeypatch.setenv("FINPATH_ADMIN_PASSWORD_HASH", password_hash("admin-test-password"))
    client = TestClient(api.app)
    user_path = "/v1/demo/users/contest-user"
    assert client.get(f"{user_path}/transactions").status_code == 401
    assert client.post("/auth/login", json={"role": "user", "identifier": "0900000000", "password": "bad"}).status_code == 401
    user = client.post("/auth/login", json={"role": "user", "identifier": "0900000000", "password": "user-test-password"}).json()
    admin = client.post("/auth/login", json={"role": "admin", "identifier": "admin@example.test", "password": "admin-test-password"}).json()
    user_headers = {"Authorization": f"Bearer {user['token']}"}
    admin_headers = {"Authorization": f"Bearer {admin['token']}"}
    assert client.get(f"{user_path}/transactions", headers=user_headers).status_code == 200
    assert client.get("/v1/demo/users/someone-else/transactions", headers=user_headers).status_code == 403
    assert client.get("/v1/demo/admin/dashboards/default", headers=user_headers).status_code == 403
    assert client.get(f"{user_path}/transactions", headers=admin_headers).status_code == 403
    assert client.get("/v1/demo/admin/dashboards/default", headers=admin_headers).status_code == 200
    tampered = user['token'][:-2] + "AA"
    assert client.get(f"{user_path}/transactions", headers={"Authorization": f"Bearer {tampered}"}).status_code == 401
    goal = {"name": "Học phí", "target_amount": 1000000, "target_date": datetime.now(timezone.utc).isoformat()}
    assert client.post(f"{user_path}/goal", json=goal, headers=user_headers).status_code == 200
    second = client.post(f"{user_path}/goal", json=goal, headers=user_headers)
    assert second.status_code == 409
    assert second.json()["detail"]["code"] == "GOAL_LIMIT_REACHED"


def test_login_throttles_repeated_failures(monkeypatch, tmp_path):
    from finpath import auth
    monkeypatch.setattr(api, "store", SQLiteStore(str(tmp_path / "rate.db")))
    monkeypatch.setenv("FINPATH_AUTH_SECRET", "test-only-secret-with-at-least-32-characters")
    monkeypatch.setenv("FINPATH_USER_IDENTIFIER", "rate-test-user")
    monkeypatch.setenv("FINPATH_USER_PASSWORD_HASH", password_hash("correct-password"))
    auth._attempts.clear()
    client = TestClient(api.app)
    payload = {"role": "user", "identifier": "rate-test-user", "password": "wrong"}
    for _ in range(5):
        assert client.post("/auth/login", json=payload).status_code == 401
    payload["password"] = "correct-password"
    assert client.post("/auth/login", json=payload).status_code == 429
    auth._attempts.clear()
    assert client.post("/auth/login", json=payload).status_code == 200


def test_dashboard_confirmation_rejects_changed_draft(monkeypatch, tmp_path):
    monkeypatch.setattr(api, "store", SQLiteStore(str(tmp_path / "draft.db")))
    monkeypatch.setenv("FINPATH_AUTH_SECRET", "test-only-secret-with-at-least-32-characters")
    monkeypatch.setenv("FINPATH_ADMIN_IDENTIFIER", "admin@example.test")
    monkeypatch.setenv("FINPATH_ADMIN_PASSWORD_HASH", password_hash("admin-test-password"))
    client = TestClient(api.app)
    token = client.post("/auth/login", json={"role": "admin", "identifier": "admin@example.test",
                                              "password": "admin-test-password"}).json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    draft = client.post("/v1/demo/admin/dashboard/drafts", json={"prompt": "Mức bất thường trong 90 ngày?"},
                        headers=headers).json()
    assert draft["status"] == "draft"
    plan = {key: draft[key] for key in ("question", "metric", "cohort", "period_days", "comparison", "blocks")}
    plan["period_days"] = 30
    changed = client.post("/v1/demo/admin/dashboard/confirm",
                          json={"draft_id": draft["draft_id"], "plan": plan}, headers=headers)
    assert changed.status_code == 409
    impact_draft = client.post("/v1/demo/admin/dashboard/drafts",
                               json={"prompt": "Mức tác động của khoản chi trong 90 ngày?"}, headers=headers).json()
    assert impact_draft["metric"] == "impact_score"
    impact_plan = {key: impact_draft[key] for key in ("question", "metric", "cohort", "period_days", "comparison", "blocks")}
    confirmed = client.post("/v1/demo/admin/dashboard/confirm",
                            json={"draft_id": impact_draft["draft_id"], "plan": impact_plan}, headers=headers)
    assert confirmed.status_code == 200
    assert confirmed.json()["definition"]["template_id"] == "impact_distribution_v2"


def test_delete_user_data_refreshes_gold(monkeypatch, tmp_path):
    store = SQLiteStore(str(tmp_path / "erase.db"))
    monkeypatch.setattr(api, "store", store)
    from finpath.domain import Transaction
    store.ingest(Transaction("t1", "contest-user", 100, "out", datetime.now(timezone.utc), "manual", 1), "once")
    from finpath.medallion import publish_silver_report
    publish_silver_report(store, report_id="t1", user_id="contest-user", occurred_at=datetime.now(timezone.utc),
                          amount=100, recovery_days=None, anomaly_level="low", has_goal=False, model_version="test")
    with store._connect() as db:
        before = db.execute("SELECT silver_revision FROM medallion_state WHERE id=1").fetchone()[0]
    store.delete_user_data("contest-user")
    assert store.transactions("contest-user") == []
    with store._connect() as db:
        after = db.execute("SELECT silver_revision FROM medallion_state WHERE id=1").fetchone()[0]
        assert db.execute("SELECT COUNT(*) FROM silver_reports WHERE user_id='contest-user'").fetchone()[0] == 0
    assert after == before + 1
