"""Persistence port and SQLite adapter for the first single-process deployment."""
import sqlite3
import json
from contextlib import contextmanager
from datetime import timedelta, timezone
from datetime import datetime
from pathlib import Path
from typing import Protocol

from .domain import Transaction
from .ml import GoalContext


class IdempotencyConflict(ValueError):
    pass


class Store(Protocol):
    def ingest(self, transaction: Transaction, key: str) -> tuple[str, bool]: ...
    def transactions(self, user_id: str) -> list[Transaction]: ...
    def transaction(self, user_id: str, transaction_id: str) -> Transaction | None: ...
    def save_goal(self, user_id: str, goal: GoalContext) -> None: ...
    def goal(self, user_id: str) -> GoalContext | None: ...
    def publish_report(self, *, report_id: str, user_id: str, occurred_at: datetime, amount: int,
                       recovery_days: int | None, anomaly_level: str | None, has_goal: bool,
                       model_version: str, impact_score: float | None = None) -> bool: ...


class SQLiteStore:
    def __init__(self, path: str):
        self.path = path
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS bronze_events (
                    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, source TEXT NOT NULL,
                    source_event_key TEXT NOT NULL, received_at TEXT NOT NULL,
                    normalized_payload TEXT NOT NULL, UNIQUE(user_id,source_event_key)
                );
                CREATE TABLE IF NOT EXISTS transactions (
                    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, amount INTEGER NOT NULL,
                    direction TEXT NOT NULL, occurred_at TEXT NOT NULL, source TEXT NOT NULL,
                    parse_confidence REAL NOT NULL, idempotency_key TEXT NOT NULL,
                    UNIQUE(user_id, idempotency_key)
                );
                CREATE INDEX IF NOT EXISTS idx_transactions_user_time
                    ON transactions(user_id, occurred_at);
                CREATE TABLE IF NOT EXISTS goals (
                    user_id TEXT PRIMARY KEY, payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS silver_reports (
                    report_id TEXT PRIMARY KEY, user_id TEXT NOT NULL,
                    occurred_at TEXT NOT NULL, amount INTEGER NOT NULL,
                    recovery_days INTEGER, anomaly_level TEXT,
                    has_goal INTEGER NOT NULL, model_version TEXT NOT NULL,
                    impact_score REAL
                );
                CREATE INDEX IF NOT EXISTS idx_silver_reports_time ON silver_reports(occurred_at);
                CREATE TABLE IF NOT EXISTS gold_definitions (
                    id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, kind TEXT NOT NULL,
                    plan_json TEXT NOT NULL, template_id TEXT NOT NULL, template_version TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS gold_snapshots (
                    definition_id TEXT PRIMARY KEY REFERENCES gold_definitions(id),
                    source_revision INTEGER NOT NULL, built_at TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS medallion_state (
                    id INTEGER PRIMARY KEY CHECK(id=1), silver_revision INTEGER NOT NULL,
                    admin_demo_mode INTEGER NOT NULL DEFAULT 0
                );
                INSERT OR IGNORE INTO medallion_state(id,silver_revision) VALUES (1,0);
                CREATE TABLE IF NOT EXISTS dashboard_drafts (
                    id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, plan_json TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                );
            """)
            columns = {row[1] for row in db.execute("PRAGMA table_info(silver_reports)")}
            if "impact_score" not in columns:
                db.execute("ALTER TABLE silver_reports ADD COLUMN impact_score REAL")
            state_columns = {row[1] for row in db.execute("PRAGMA table_info(medallion_state)")}
            if "admin_demo_mode" not in state_columns:
                db.execute("ALTER TABLE medallion_state ADD COLUMN admin_demo_mode INTEGER NOT NULL DEFAULT 0")

    @contextmanager
    def _connect(self):
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        try:
            with db:
                yield db
        finally:
            db.close()

    def ingest(self, transaction: Transaction, key: str) -> tuple[str, bool]:
        with self._connect() as db:
            try:
                import json
                from datetime import timezone
                db.execute("""INSERT INTO bronze_events
                    (id,user_id,source,source_event_key,received_at,normalized_payload)
                    VALUES (?,?,?,?,?,?)""", (transaction.id, transaction.user_id, transaction.source, key,
                    datetime.now(timezone.utc).isoformat(), json.dumps({
                        "amount": transaction.amount, "direction": transaction.direction,
                        "occurred_at": transaction.occurred_at.isoformat(),
                        "parse_confidence": transaction.parse_confidence})))
                db.execute("""INSERT INTO transactions
                    (id,user_id,amount,direction,occurred_at,source,parse_confidence,idempotency_key)
                    VALUES (?,?,?,?,?,?,?,?)""",
                    (transaction.id, transaction.user_id, transaction.amount, transaction.direction,
                     transaction.occurred_at.isoformat(), transaction.source, transaction.parse_confidence, key))
                return transaction.id, False
            except sqlite3.IntegrityError:
                row = db.execute("SELECT * FROM transactions WHERE user_id=? AND idempotency_key=?",
                                 (transaction.user_id, key)).fetchone()
                if row is None:
                    raise
                if (row["amount"], row["direction"], row["occurred_at"], row["source"], row["parse_confidence"]) != (
                    transaction.amount, transaction.direction, transaction.occurred_at.isoformat(),
                    transaction.source, transaction.parse_confidence):
                    raise IdempotencyConflict("idempotency key reused with different transaction")
                return row["id"], True

    def transactions(self, user_id: str) -> list[Transaction]:
        with self._connect() as db:
            rows = db.execute("SELECT * FROM transactions WHERE user_id=? ORDER BY occurred_at DESC, id DESC",
                              (user_id,)).fetchall()
        return [self._transaction(row) for row in rows]

    def transaction(self, user_id: str, transaction_id: str) -> Transaction | None:
        with self._connect() as db:
            row = db.execute("SELECT * FROM transactions WHERE user_id=? AND id=?", (user_id, transaction_id)).fetchone()
        return self._transaction(row) if row else None

    @staticmethod
    def _transaction(row: sqlite3.Row) -> Transaction:
        return Transaction(row["id"], row["user_id"], row["amount"], row["direction"],
                           datetime.fromisoformat(row["occurred_at"]), row["source"], row["parse_confidence"])

    def save_goal(self, user_id: str, goal: GoalContext) -> None:
        with self._connect() as db:
            db.execute("""INSERT INTO goals(user_id,payload) VALUES (?,?)
                ON CONFLICT(user_id) DO UPDATE SET payload=excluded.payload""", (user_id, goal.model_dump_json()))

    def create_goal(self, user_id: str, goal: GoalContext) -> bool:
        with self._connect() as db:
            return bool(db.execute("INSERT OR IGNORE INTO goals(user_id,payload) VALUES (?,?)",
                                   (user_id, goal.model_dump_json())).rowcount)

    def goal(self, user_id: str) -> GoalContext | None:
        with self._connect() as db:
            row = db.execute("SELECT payload FROM goals WHERE user_id=?", (user_id,)).fetchone()
        return GoalContext.model_validate_json(row["payload"]) if row else None

    def delete_goal(self, user_id: str) -> None:
        with self._connect() as db:
            db.execute("DELETE FROM goals WHERE user_id=?", (user_id,))

    def delete_user_data(self, user_id: str) -> None:
        with self._connect() as db:
            db.execute("DELETE FROM bronze_events WHERE user_id=?", (user_id,))
            db.execute("DELETE FROM transactions WHERE user_id=?", (user_id,))
            db.execute("DELETE FROM goals WHERE user_id=?", (user_id,))
            removed = db.execute("DELETE FROM silver_reports WHERE user_id=?", (user_id,)).rowcount
            if removed:
                db.execute("UPDATE medallion_state SET silver_revision=silver_revision+1 WHERE id=1")

    def publish_report(self, **kwargs) -> bool:
        from .medallion import publish_silver_report
        return publish_silver_report(self, **kwargs)

    def save_draft(self, draft_id: str, owner_id: str, plan: dict) -> None:
        expiry = datetime.now(timezone.utc) + timedelta(hours=1)
        with self._connect() as db:
            db.execute("INSERT INTO dashboard_drafts(id,owner_id,plan_json,expires_at) VALUES (?,?,?,?)",
                       (draft_id, owner_id, json.dumps(plan), expiry.isoformat()))

    def draft(self, draft_id: str, owner_id: str) -> dict | None:
        with self._connect() as db:
            row = db.execute("SELECT plan_json,expires_at FROM dashboard_drafts WHERE id=? AND owner_id=?",
                             (draft_id, owner_id)).fetchone()
        if row is None or datetime.fromisoformat(row["expires_at"]) <= datetime.now(timezone.utc):
            return None
        return json.loads(row["plan_json"])
