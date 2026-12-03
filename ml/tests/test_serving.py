import pandas as pd

from finpath_ml.serving import _normalize_history


def test_empty_history_normalizes_for_fail_open():
    result = _normalize_history(pd.DataFrame())
    assert result.empty
    assert set(result.columns) == {"date", "amount", "direction", "customer_id"}
