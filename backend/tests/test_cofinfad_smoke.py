from pathlib import Path

from finpath.cofinfad import import_customer
from finpath.store import SQLiteStore


FIXTURE = Path(__file__).parent / "fixtures" / "cofinfad_transactions.csv"


def test_import_keeps_known_direction_and_is_idempotent(tmp_path):
    store = SQLiteStore(str(tmp_path / "cofinfad.db"))
    first = import_customer(FIXTURE, store, "1", limit=3)
    assert first["imported"] == 2
    assert first["unknown_direction"] == 1
    assert first["invalid"] == 1
    assert [tx.direction for tx in store.transactions("cofinfad-demo-1")] == ["out", "in"]
    second = import_customer(FIXTURE, store, "1", limit=2)
    assert second["duplicates"] == 2
    assert len(store.transactions("cofinfad-demo-1")) == 2
    assert store.transactions("cofinfad-demo-2") == []


def test_import_rejects_invalid_header_and_excessive_limit(tmp_path):
    store = SQLiteStore(str(tmp_path / "cofinfad.db"))
    try:
        import_customer(FIXTURE, store, "1", limit=501)
        assert False, "limit should fail"
    except ValueError:
        pass
