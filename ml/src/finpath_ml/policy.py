from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any, Literal


@dataclass(frozen=True)
class AlertPolicyConfig:
    version: str = "impact-policy-v1"
    impact_threshold: float = 0.5897821575751374
    high_impact_threshold: float = 0.75
    min_history: int = 20
    min_parse_confidence: float = 0.60


def decide_alert(
    *,
    kind: Literal["actual", "hypothetical"],
    impact_score: float | None,
    spending_load_share_7d: float | None,
    behavior_level: str | None,
    history_count: int,
    parse_confidence: float,
    config: AlertPolicyConfig = AlertPolicyConfig(),
) -> dict[str, Any]:
    """Fail open and keep Behavioral Difference out of the hard alert gate."""
    reasons: list[str] = []
    if history_count < config.min_history:
        reasons.append("INSUFFICIENT_PERSONAL_HISTORY")
    if parse_confidence < config.min_parse_confidence:
        reasons.append("LOW_PARSE_CONFIDENCE")
    if impact_score is None:
        reasons.append("IMPACT_UNAVAILABLE")

    scorable = not reasons
    should_alert = bool(
        kind == "actual"
        and scorable
        and impact_score is not None
        and impact_score >= config.impact_threshold
    )
    if impact_score is not None and impact_score >= config.impact_threshold:
        reasons.append("MATERIAL_SPENDING_LOAD")
    if spending_load_share_7d is not None and spending_load_share_7d >= 0.50:
        reasons.append("LARGE_SHARE_OF_7D_SPENDING")
    if behavior_level in {"noticeable_difference", "strong_difference"}:
        reasons.append("BEHAVIOR_DIFFERS_FROM_PERSONAL_HISTORY")

    if not scorable:
        severity = "insufficient_data"
    elif impact_score is not None and impact_score >= config.high_impact_threshold:
        severity = "high"
    elif should_alert or (
        kind == "hypothetical"
        and impact_score is not None
        and impact_score >= config.impact_threshold
    ):
        severity = "medium"
    else:
        severity = "low"

    return {
        "policy_version": config.version,
        "policy_config": asdict(config),
        "status": "ready" if scorable else "insufficient_data",
        "delivery": "alert" if should_alert else "report_only",
        "should_alert": should_alert,
        "severity": severity,
        "reason_codes": reasons,
        "behavior_used_as_hard_gate": False,
    }
