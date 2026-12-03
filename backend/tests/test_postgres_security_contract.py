from pathlib import Path
from uuid import UUID

import pytest
from pglast import parse_sql

from finpath.postgres_context import admin_transaction, user_transaction

MIGRATIONS = Path(__file__).resolve().parents[1] / "migrations"


def test_postgres_migration_and_security_smoke_parse():
    assert len(parse_sql((MIGRATIONS / "001_medallion.sql").read_text(encoding="utf-8"))) >= 60
    assert len(parse_sql((MIGRATIONS / "security_smoke.sql").read_text(encoding="utf-8"))) >= 15


def test_role_and_rls_contract_has_no_admin_raw_grant():
    ddl = (MIGRATIONS / "001_medallion.sql").read_text(encoding="utf-8")
    for table in ("bronze.ingest_event", "silver.transaction_event", "silver.goal",
                  "silver.consent", "silver.scenario", "silver.report", "silver.report_activity",
                  "silver.alert_decision", "gold.definition", "gold.snapshot", "gold.draft", "gold.refresh_audit"):
        assert f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY" in ddl
        assert f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY" in ddl
    assert "GRANT SELECT ON gold.definition, gold.snapshot, gold.draft TO fp_admin_reader" in ddl
    assert "GRANT SELECT ON silver.report, silver.report_activity TO fp_gold_builder" in ddl
    for line in ddl.splitlines():
        if line.startswith("GRANT ") and "fp_admin_reader" in line:
            assert "silver." not in line and "bronze." not in line
    assert "FOREIGN KEY (transaction_id,user_id)" in ddl
    assert "FOREIGN KEY (bronze_event_id,user_id)" in ddl


class FakeTransaction:
    def __init__(self, connection):
        self.connection = connection

    def __enter__(self):
        self.connection.active = True

    def __exit__(self, *args):
        self.connection.active = False


class FakeConnection:
    def __init__(self):
        self.active = False
        self.calls = []

    def transaction(self):
        return FakeTransaction(self)

    def execute(self, sql, params):
        assert self.active
        self.calls.append((sql, params))


def test_identity_context_is_transaction_local_and_parameterized():
    connection = FakeConnection()
    user_id = UUID("11111111-1111-4111-8111-111111111111")
    with user_transaction(connection, user_id):
        assert connection.active
    assert not connection.active
    assert connection.calls == [("SELECT set_config('finpath.user_id', %s, true)", (str(user_id),))]
    with pytest.raises(TypeError):
        with admin_transaction(connection, "spoofed-id"):
            pass
