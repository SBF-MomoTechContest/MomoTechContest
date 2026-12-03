from datetime import date

from finpath.store import SQLiteStore
from scripts.seed_demo_history import sample_history


def test_demo_history_is_plausible_and_repeatable(tmp_path):
    store = SQLiteStore(str(tmp_path / "seed.db"))
    events = list(sample_history(date(2026, 12, 3)))
    assert 80 <= len(events) <= 130
    assert any(tx.direction == "in" and tx.amount == 18_000_000 for tx, _ in events)
    assert any(tx.direction == "out" and tx.amount == 5_500_000 for tx, _ in events)
    assert len({key for _, key in events}) == len(events)
    for transaction, key in events:
        assert store.ingest(transaction, key)[1] is False
    for transaction, key in sample_history(date(2026, 12, 3)):
        assert store.ingest(transaction, key)[1] is True
    assert len(store.transactions("contest-user")) == len(events)
