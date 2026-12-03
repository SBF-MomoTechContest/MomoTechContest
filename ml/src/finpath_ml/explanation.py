from __future__ import annotations

from typing import Any


def _money(value: float | int) -> str:
    return f"{round(float(value)):,}".replace(",", ".") + "₫"


def build_explanation(result: dict[str, Any], amount: float) -> dict[str, Any]:
    """Map validated facts to UI copy; an LLM may paraphrase but not add facts."""
    behavior = result.get("behavior")
    impact = result.get("impact")
    plan = result.get("action_plan")
    decision = result["alert_decision"]
    kind = result["kind"]

    if kind == "hypothetical":
        eyebrow = "Kịch bản dự tính"
        title = "Nếu bạn chi khoản này"
    else:
        eyebrow = "Báo cáo giao dịch"
        title = (
            "Khoản chi này đáng chú ý"
            if decision["should_alert"]
            else "Khoản chi đã được phân tích"
        )

    sections: list[dict[str, str]] = []
    if behavior is not None:
        percentile = int(behavior["personal_extremeness_percentile"])
        if behavior["level"] == "strong_difference":
            wording = f"Khoản này khác rõ so với lịch sử, ở mức khác biệt khoảng {percentile}%."
        elif behavior["level"] == "noticeable_difference":
            wording = f"Khoản này khác đáng kể so với lịch sử, ở mức khác biệt khoảng {percentile}%."
        else:
            wording = f"Khoản này vẫn nằm trong nhịp giao dịch thường thấy ({percentile}% khác biệt)."
        sections.append({"key": "behavior", "title": "So với thói quen", "text": wording})

    if impact is not None:
        share = round(float(impact["spending_load_share"]["7"]) * 100)
        days = round(float(impact["equivalent_spending_days"]), 1)
        sections.append(
            {
                "key": "impact",
                "title": "Tác động quan sát được",
                "text": (
                    f"Khoản này bằng khoảng {share}% mức chi dự kiến trong 7 ngày "
                    f"và tương đương {days} ngày chi tiêu điển hình."
                ),
            }
        )

    if plan is not None:
        sections.append(
            {
                "key": "plan",
                "title": "Một cách tự cân đối",
                "text": (
                    f"Nếu muốn tự bù trong {plan['primary_horizon_days']} ngày, "
                    f"mức tham chiếu là {_money(plan['reference_adjustment_per_day'])} mỗi ngày."
                ),
            }
        )

    return {
        "eyebrow": eyebrow,
        "title": title,
        "amount": _money(amount),
        "delivery": decision["delivery"],
        "sections": sections,
        "evidence": {
            "observed_transaction_count": result["observed_transaction_count"],
            "observation_span_days": result["observation_span_days"],
            "coverage_level": result["coverage_level"],
            "reason_codes": decision["reason_codes"],
        },
        "scope_note": "Ước tính chỉ từ các giao dịch quan sát được; không suy ra số dư tài khoản.",
        "llm_guardrail": "Chỉ được diễn đạt lại các fact trên; cấm tạo thêm số hoặc lời khuyên.",
    }
