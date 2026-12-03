import pandas as pd

from finpath_ml.monitoring import (
    feedback_summary,
    monitoring_report,
    population_stability_index,
)


def test_identical_distribution_has_zero_psi():
    values = pd.Series(range(100), dtype=float)
    assert population_stability_index(values, values) == 0.0


def test_monitoring_gate_uses_operational_metrics():
    frame = pd.DataFrame(
        {
            "behavior_pvalue": [0.01, 0.5] * 50,
            "impact_score": [0.2, 0.7] * 50,
            "should_alert": [False] * 95 + [True] * 5,
            "coverage_level": ["medium"] * 100,
            "latency_ms": [200.0] * 100,
        }
    )
    report = monitoring_report(frame, frame)
    assert report["gate"]["passed"] is True


def test_feedback_is_not_anomaly_ground_truth():
    summary = feedback_summary(
        pd.DataFrame({"event": ["opened", "plan_selected", "not_relevant"]})
    )
    assert "forbidden_use" in summary
    assert "anomaly" in summary["forbidden_use"]
