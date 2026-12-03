from finpath_ml.tuning import CANDIDATES, MODEL_CONFIGS, _promotion_gate


def _result(recall_2x: float, recall_3x: float, alert_range: float = 0.01):
    return {
        "stability": {
            "recall_5pct_mean": {"2x": recall_2x, "3x": recall_3x, "5x": 0.8},
            "alert_rate_5pct_range": alert_range,
        }
    }


def test_candidate_features_and_model_configs_are_resolvable():
    assert CANDIDATES[0]["name"] == "baseline"
    assert all(candidate["model_config"] in MODEL_CONFIGS for candidate in CANDIDATES)


def test_promotion_requires_holdout_improvement():
    gate = _promotion_gate(_result(0.33, 0.58), _result(0.30, 0.54))
    assert gate["passed"]
    failed = _promotion_gate(_result(0.30, 0.54), _result(0.30, 0.54))
    assert not failed["passed"]
