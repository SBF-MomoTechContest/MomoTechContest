import numpy as np
import pandas as pd

from finpath_ml.impact import add_counterfactual_impact, quantile_cdf


def _prediction_row(amount: float = 50.0) -> pd.DataFrame:
    row = {"candidate_outflow": amount}
    for horizon in (7, 14, 30):
        row[f"q10_net_{horizon}"] = -100.0
        row[f"q50_net_{horizon}"] = 100.0 * horizon / 7
        row[f"q90_net_{horizon}"] = 300.0 * horizon / 7
        row[f"q10_outflow_{horizon}"] = 50.0 * horizon / 7
        row[f"q50_outflow_{horizon}"] = 100.0 * horizon / 7
        row[f"q90_outflow_{horizon}"] = 300.0 * horizon / 7
    return pd.DataFrame([row])


def test_quantile_cdf_is_monotonic_and_hits_knots():
    q10 = np.array([-10.0])
    q50 = np.array([0.0])
    q90 = np.array([10.0])
    values = [quantile_cdf(x, q10, q50, q90)[0] for x in (-10.0, 0.0, 10.0)]
    assert np.allclose(values, [0.1, 0.5, 0.9])
    assert values == sorted(values)


def test_candidate_can_only_increase_pressure():
    scored = add_counterfactual_impact(_prediction_row())
    for horizon in (7, 14, 30):
        assert scored.loc[0, f"pressure_after_{horizon}"] >= scored.loc[
            0, f"pressure_before_{horizon}"
        ]
        assert 0 <= scored.loc[0, f"pressure_delta_{horizon}"] <= 1


def test_larger_candidate_has_no_smaller_impact():
    small = add_counterfactual_impact(_prediction_row(10.0)).loc[0, "impact_score"]
    large = add_counterfactual_impact(_prediction_row(200.0)).loc[0, "impact_score"]
    assert large >= small
