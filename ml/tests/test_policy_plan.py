from finpath_ml.plan import build_action_plan
from finpath_ml.policy import AlertPolicyConfig, decide_alert


def test_behavior_difference_never_forces_alert():
    result = decide_alert(
        kind="actual",
        impact_score=0.20,
        spending_load_share_7d=0.20,
        behavior_level="strong_difference",
        history_count=100,
        parse_confidence=0.99,
    )
    assert result["should_alert"] is False
    assert result["behavior_used_as_hard_gate"] is False


def test_material_actual_transaction_alerts():
    config = AlertPolicyConfig(impact_threshold=0.50)
    result = decide_alert(
        kind="actual",
        impact_score=0.70,
        spending_load_share_7d=0.60,
        behavior_level="usual_range",
        history_count=100,
        parse_confidence=0.99,
        config=config,
    )
    assert result["should_alert"] is True
    assert result["delivery"] == "alert"


def test_hypothetical_is_always_report_only():
    result = decide_alert(
        kind="hypothetical",
        impact_score=0.90,
        spending_load_share_7d=0.90,
        behavior_level="strong_difference",
        history_count=100,
        parse_confidence=0.99,
    )
    assert result["should_alert"] is False
    assert result["delivery"] == "report_only"


def test_missing_history_fails_open():
    result = decide_alert(
        kind="actual",
        impact_score=0.90,
        spending_load_share_7d=0.90,
        behavior_level="strong_difference",
        history_count=5,
        parse_confidence=0.99,
    )
    assert result["status"] == "insufficient_data"
    assert result["should_alert"] is False


def test_action_plan_is_directly_recomputable():
    plan = build_action_plan(amount=3_000_000, expected_outflow_30d=9_000_000, impact_score=0.80)
    assert plan["primary_horizon_days"] == 30
    assert plan["reference_adjustment_per_day"] == 100_000
    assert plan["observed_daily_spending_cadence"] == 300_000
