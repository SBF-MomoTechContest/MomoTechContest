import numpy as np
import pandas as pd

from finpath_ml.forecast import (
    _forward_sum,
    build_forecast_dataset,
    build_forecast_feature_row,
    evaluate_forecast_robustness,
    signed_expm1,
    signed_log1p,
)


def test_signed_log_round_trip():
    values = np.array([-100.0, -1.0, 0.0, 2.0, 500.0])
    assert np.allclose(signed_expm1(signed_log1p(values)), values)


def test_forward_sum_excludes_current_day():
    values = pd.Series([1.0, 2.0, 3.0, 4.0])
    target = _forward_sum(values, 2)
    assert target.iloc[0] == 5.0
    assert target.iloc[1] == 7.0
    assert pd.isna(target.iloc[2])


def test_forecast_features_exclude_current_transaction():
    dates = pd.date_range("2023-01-01", periods=100, freq="D")
    frame = pd.DataFrame(
        {
            "customer_id": 1,
            "date": dates,
            "amount": 100.0,
            "direction": np.where(np.arange(100) % 5 == 0, "in", "out"),
        }
    )
    dataset, features = build_forecast_dataset(frame, min_history_days=60)
    assert not dataset.empty
    assert "transaction_count" not in features
    assert "candidate_outflow" not in features
    assert all(not feature.startswith("target_") for feature in features)


def test_serving_feature_row_matches_training_cutoff():
    dates = pd.date_range("2023-01-01", periods=100, freq="D")
    frame = pd.DataFrame(
        {
            "customer_id": 1,
            "date": dates,
            "amount": np.arange(100, dtype=float) + 1,
            "direction": np.where(np.arange(100) % 5 == 0, "in", "out"),
        }
    )
    dataset, features = build_forecast_dataset(frame, min_history_days=60)
    expected = dataset.loc[dataset["date"].eq(pd.Timestamp("2023-03-07")), features]
    actual = build_forecast_feature_row(
        frame.loc[frame["date"] < "2023-03-07"], "2023-03-07"
    )[features]
    pd.testing.assert_frame_equal(
        actual.reset_index(drop=True), expected.reset_index(drop=True), check_dtype=False
    )


def test_forecast_robustness_reports_weekly_coverage():
    rows = []
    for date in pd.date_range("2023-11-01", periods=14):
        row = {"date": date}
        for kind in ("net", "outflow"):
            for horizon in (7, 14, 30):
                row[f"actual_{kind}_{horizon}"] = 10.0
                row[f"q10_{kind}_{horizon}"] = 0.0
                row[f"q50_{kind}_{horizon}"] = 10.0
                row[f"q90_{kind}_{horizon}"] = 20.0
        rows.append(row)
    report = evaluate_forecast_robustness(pd.DataFrame(rows))
    assert report["gate"]["passed"] is False  # 100% coverage is over-wide.
    assert "h7" in report["metrics"]["outflow"]
