from finpath_ml.explanation import build_explanation


def test_explanation_uses_only_structured_results():
    result = {
        "kind": "actual",
        "behavior": {"personal_extremeness_percentile": 97, "level": "noticeable_difference"},
        "impact": {"spending_load_share": {"7": 0.62}, "equivalent_spending_days": 8.4},
        "action_plan": {"primary_horizon_days": 30, "reference_adjustment_per_day": 100_000},
        "alert_decision": {"should_alert": True, "delivery": "alert", "reason_codes": ["X"]},
        "observed_transaction_count": 80,
        "observation_span_days": 90,
        "coverage_level": "medium",
    }
    output = build_explanation(result, 3_000_000)
    text = " ".join(section["text"] for section in output["sections"])
    assert "62%" in text
    assert "100.000₫" in text
    assert output["amount"] == "3.000.000₫"
    assert output["delivery"] == "alert"
