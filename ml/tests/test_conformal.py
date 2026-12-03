import numpy as np
import pandas as pd

from finpath_ml.conformal import (
    adaptive_alpha_path,
    conformal_labels,
    conformal_pvalues,
    fit_mondrian_calibrator,
    format_behavior_output,
    normalized_upper_residual,
    profile_scorable_mask,
)


def _frame(size: int) -> pd.DataFrame:
    return pd.DataFrame(
        {
            "type": ["Payment"] * size,
            "history_count": np.arange(20, 20 + size),
        }
    )


def test_normalized_residual_uses_predictive_width():
    actual = np.array([3.0, 3.0])
    q50 = np.array([1.0, 1.0])
    q95 = np.array([2.0, 2.5])
    scores = normalized_upper_residual(actual, q50, q95)
    assert scores[0] > scores[1]


def test_conformal_pvalue_decreases_for_more_extreme_score():
    calibration = _frame(300)
    scores = np.linspace(-1, 1, 300)
    calibrator = fit_mondrian_calibrator(calibration, scores, min_group_size=20)
    test = pd.DataFrame({"type": ["Payment", "Payment"], "history_count": [25, 25]})
    pvalues = conformal_pvalues(calibrator, test, np.array([-0.9, 0.0]))
    assert pvalues[1] < pvalues[0]
    assert np.all((pvalues > 0) & (pvalues <= 1))


def test_three_state_label_policy():
    labels = conformal_labels(np.array([0.50, 0.03, 0.005]))
    assert labels.tolist() == ["normal", "uncertain", "high_confidence_outlier"]


def test_adaptive_alpha_reduces_after_excess_alerts():
    pvalues = np.full(100, 0.001)
    alpha_path, alerts = adaptive_alpha_path(pvalues, target_rate=0.05, gamma=0.001)
    assert alerts.any()
    assert alpha_path[-1] < alpha_path[0]


def test_missing_core_profile_fails_open():
    frame = pd.DataFrame(
        {
            "prior_user_mean": [1.0, np.nan],
            "prior_user_std": [0.2, np.nan],
            "prior_user_q95": [1.5, np.nan],
        }
    )
    assert profile_scorable_mask(frame).tolist() == [True, False]


def test_behavior_output_contract_is_human_facing():
    frame = pd.DataFrame(
        {
            "conformal_pvalue": [0.005, 0.50],
            "history_count": [120, 30],
            "amount": [200.0, 20.0],
            "predicted_q95_amount": [100.0, 30.0],
        }
    )
    output = format_behavior_output(frame)
    assert output["behavior_level"].tolist() == ["strong_difference", "usual_range"]
    assert output["coverage_level"].tolist() == ["high", "limited"]
    assert output["personal_extremeness_percentile"].between(0, 100).all()
