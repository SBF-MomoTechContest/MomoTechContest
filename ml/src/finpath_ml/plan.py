from __future__ import annotations

from typing import Any


def build_action_plan(
    *,
    amount: float,
    expected_outflow_30d: float,
    impact_score: float,
) -> dict[str, Any]:
    """Return transparent arithmetic references, not financial instructions."""
    amount = max(float(amount), 0.0)
    expected_outflow_30d = max(float(expected_outflow_30d), 0.0)
    daily_reference_30d = amount / 30
    daily_reference_14d = amount / 14
    observed_daily_cadence = expected_outflow_30d / 30

    if impact_score >= 0.75:
        primary_horizon = 30
        reason = "SPREAD_ADJUSTMENT_TO_REDUCE_DAILY_LOAD"
    else:
        primary_horizon = 14
        reason = "SHORT_ADJUSTMENT_WINDOW_IS_COMPARABLE_TO_OBSERVED_CADENCE"

    return {
        "plan_version": "transparent-plan-v1",
        "primary_horizon_days": primary_horizon,
        "reference_adjustment_per_day": round(
            amount / primary_horizon
        ),
        "alternatives": [
            {"days": 14, "reference_adjustment_per_day": round(daily_reference_14d)},
            {"days": 30, "reference_adjustment_per_day": round(daily_reference_30d)},
        ],
        "observed_daily_spending_cadence": round(observed_daily_cadence),
        "reason_code": reason,
        "wording_guardrail": (
            "Mức tham chiếu nếu người dùng muốn tự bù khoản chi; không phải yêu cầu "
            "hay khẳng định về số dư."
        ),
    }
