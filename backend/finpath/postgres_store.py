"""PostgreSQL adapter for the contest store and approved Gold queries.

The API is the only SQL caller. This adapter does not execute model-authored SQL.
"""
from contextlib import contextmanager
from datetime import datetime, timezone
import json
import re

from .domain import Transaction
from .store import IdempotencyConflict, SQLiteStore


class Row(dict):
    def __getitem__(self, key):
        if isinstance(key, int):
            return tuple(self.values())[key]
        return super().__getitem__(key)


class Cursor:
    def __init__(self, cursor):
        self.cursor = cursor
        self.rowcount = cursor.rowcount

    def _wrap(self, values):
        if values is None:
            return None
        return Row(zip((column.name for column in self.cursor.description), values))

    def fetchone(self):
        return self._wrap(self.cursor.fetchone())

    def fetchall(self):
        return [self._wrap(row) for row in self.cursor.fetchall()]

    def __iter__(self):
        return iter(self.fetchall())


def postgres_sql(sql: str) -> str:
    """Translate only the small SQLite syntax used by the approved store SQL."""
    ignore = bool(re.search(r"\bINSERT\s+OR\s+IGNORE\s+INTO\b", sql, re.I))
    if ignore:
        sql = re.sub(r"\bINSERT\s+OR\s+IGNORE\s+INTO\b", "INSERT INTO", sql, count=1, flags=re.I)
        sql = sql.rstrip().rstrip(";") + " ON CONFLICT DO NOTHING"
    sql = sql.replace("?", "%s")
    sql = sql.replace("strftime('%Y-%m',occurred_at)", "substring(occurred_at from 1 for 7)")
    return sql


class Connection:
    def __init__(self, connection):
        self.connection = connection

    def execute(self, sql, parameters=()):
        return Cursor(self.connection.execute(postgres_sql(sql), parameters))

    def set_progress_handler(self, callback, _steps):
        if callback is None:
            from psycopg.pq import TransactionStatus
            if self.connection.info.transaction_status == TransactionStatus.INERROR:
                return
        self.connection.execute("SET LOCAL statement_timeout = '2000ms'" if callback else
                                "SET LOCAL statement_timeout = '0'")


class PostgresStore(SQLiteStore):
    """Same service contract as SQLiteStore; schema is installed by migration."""

    def __init__(self, url: str):
        if not url.startswith(("postgresql://", "postgres://")):
            raise ValueError("FINPATH_DATABASE_URL must be a PostgreSQL connection URL")
        self.url = url
        with self._connect() as db:
            db.execute("SELECT silver_revision FROM medallion_state WHERE id=1").fetchone()

    @contextmanager
    def _connect(self):
        import psycopg

        with psycopg.connect(self.url, connect_timeout=10) as connection:
            connection.execute("SET LOCAL search_path = finpath, pg_catalog")
            yield Connection(connection)

    @staticmethod
    def _transaction(row):
        return Transaction(row["id"], row["user_id"], row["amount"], row["direction"],
                           datetime.fromisoformat(row["occurred_at"]), row["source"], row["parse_confidence"])

    def ingest(self, transaction: Transaction, key: str) -> tuple[str, bool]:
        with self._connect() as db:
            existing = db.execute("SELECT * FROM transactions WHERE user_id=? AND idempotency_key=? FOR UPDATE",
                                  (transaction.user_id, key)).fetchone()
            if existing:
                return self._existing(existing, transaction)
            payload = json.dumps({"amount": transaction.amount, "direction": transaction.direction,
                                  "occurred_at": transaction.occurred_at.isoformat(),
                                  "parse_confidence": transaction.parse_confidence})
            inserted = db.execute("""INSERT INTO transactions
                (id,user_id,amount,direction,occurred_at,source,parse_confidence,idempotency_key)
                VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(user_id,idempotency_key) DO NOTHING""",
                (transaction.id, transaction.user_id, transaction.amount, transaction.direction,
                 transaction.occurred_at.isoformat(), transaction.source, transaction.parse_confidence, key))
            if not inserted.rowcount:
                existing = db.execute("SELECT * FROM transactions WHERE user_id=? AND idempotency_key=?",
                                      (transaction.user_id, key)).fetchone()
                return self._existing(existing, transaction)
            db.execute("""INSERT INTO bronze_events
                (id,user_id,source,source_event_key,received_at,normalized_payload)
                VALUES (?,?,?,?,?,?)""", (transaction.id, transaction.user_id, transaction.source, key,
                datetime.now(timezone.utc).isoformat(), payload))
            return transaction.id, False

    @staticmethod
    def _existing(row, transaction):
        if row is None or (row["amount"], row["direction"], row["occurred_at"], row["source"],
                           row["parse_confidence"]) != (transaction.amount, transaction.direction,
                           transaction.occurred_at.isoformat(), transaction.source, transaction.parse_confidence):
            raise IdempotencyConflict("idempotency key reused with different transaction")
        return row["id"], True
