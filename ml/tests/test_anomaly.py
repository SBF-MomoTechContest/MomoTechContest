import numpy as np
import pandas as pd

from finpath_ml.anomaly import (
    ENHANCED_FEATURE_COLUMNS,
    FEATURE_COLUMNS,
    _prediction_quality_metrics,
    _synthetic_detection_metrics,
    build_anomaly_frame,
    temporal_split,
)


def test_features_use_only_prior_amounts():
    rows = pd.DataFrame(
        {
            "customer_id": [1, 1, 1, 1],
            "date": pd.to_datetime(["2023-08-01", "2023-08-02", "2023-09-02", "2023-11-02"]),
            "amount": [10.0, 20.0, 1_000.0, 40.0],
            "type": ["Payment", "Payment", "Payment", "Payment"],
        }
    )
    frame = build_anomaly_frame(rows, min_history=1)
    assert frame.iloc[1]["prior_user_mean"] < frame.iloc[1]["log_amount"]
    assert set(FEATURE_COLUMNS).issubset(frame.columns)
    assert set(frame["type"]) == {"out"}
    assert "type_out" in FEATURE_COLUMNS
    assert "type_Transfer" not in FEATURE_COLUMNS


def test_direction_only_runtime_contract_is_supported():
    rows = pd.DataFrame(
        {
            "customer_id": [1, 1, 1],
            "date": pd.date_range("2023-01-01", periods=3),
            "amount": [10.0, 20.0, 30.0],
            "direction": ["in", "out", "out"],
        }
    )
    frame = build_anomaly_frame(rows, min_history=1)
    assert set(frame["type"]) == {"out"}
    assert set(FEATURE_COLUMNS).issubset(frame.columns)


def test_temporal_split_is_chronological():
    rows = pd.DataFrame(
        {
            "date": pd.to_datetime(["2023-08-31", "2023-09-01", "2023-10-31", "2023-11-01"])
        }
    )
    split = temporal_split(rows)
    assert len(split["train"]) == 1
    assert len(split["validation"]) == 2
    assert len(split["test"]) == 1


def test_recent_features_do_not_use_current_amount():
    rows = pd.DataFrame(
        {
            "customer_id": [1] * 5,
            "date": pd.date_range("2023-01-01", periods=5),
            "amount": [10.0, 20.0, 30.0, 40.0, 50.0],
            "type": ["Payment"] * 5,
        }
    )
    changed = rows.copy()
    changed.loc[4, "amount"] = 50_000.0
    original_features = build_anomaly_frame(rows, min_history=1).iloc[-1]
    changed_features = build_anomaly_frame(changed, min_history=1).iloc[-1]
    for feature in ENHANCED_FEATURE_COLUMNS:
        assert original_features[feature] == changed_features[feature] or (
            pd.isna(original_features[feature]) and pd.isna(changed_features[feature])
        )


def test_extended_metrics_are_bounded_and_grouped():
    amounts = np.array([10.0, 20.0, 30.0, 40.0])
    test = pd.DataFrame(
        {
            "customer_id": [1, 1, 2, 2],
            "date": pd.to_datetime(["2023-11-01", "2023-12-01", "2023-11-02", "2023-12-02"]),
            "type": ["out", "out", "out", "out"],
            "log_amount": np.log1p(amounts),
            "prior_user_q95": np.log1p([15.0, 25.0, 35.0, 45.0]),
        }
    )
    predicted_median = np.log1p([9.0, 19.0, 29.0, 39.0])
    predicted_q95 = np.log1p([15.0, 25.0, 35.0, 45.0])

    quality = _prediction_quality_metrics(test, predicted_median, predicted_q95)
    detection = _synthetic_detection_metrics(test, predicted_q95)

    assert 0 <= quality["q95"]["coverage"] <= 1
    assert set(quality["q95"]["coverage_by_month"]) == {"2023-11", "2023-12"}
    assert 0 <= detection["synthetic_ranking"]["2x"]["model"]["roc_auc"] <= 1
    assert set(detection["synthetic_ranking"]["2x"]["model"]["recall_at_fixed_fpr"]) == {
        "1pct",
        "5pct",
        "10pct",
    }
