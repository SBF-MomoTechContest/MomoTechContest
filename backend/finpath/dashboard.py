"""Structured agent plan, semantic catalog and safe dashboard spec."""
import json
import os
import re
from typing import Protocol
from urllib.request import Request, urlopen

from .prompt_analysis import INTENT_METRICS, PromptAnalysis, RuleAnalyst, ANALYSIS_VERSION

CATALOG = {
    "impact_score": {"label": "Áp lực khoản chi so với nhịp chi tiêu dự kiến", "unit": "/100", "blocks": ["distribution", "kpi", "time_series", "cohort_bar", "amount_comparison"]},
    "recovery_days": {"label": "Thời gian phục hồi", "unit": "ngày", "blocks": ["distribution", "kpi", "cohort_bar"]},
    "report_open_rate": {"label": "Tỷ lệ mở báo cáo", "unit": "%", "blocks": ["kpi", "time_series"]},
    "plan_adjustment_rate": {"label": "Tỷ lệ điều chỉnh kế hoạch", "unit": "%", "blocks": ["kpi", "time_series"]},
    "anomaly_level": {"label": "Mức khác thường so với thói quen chi tiêu", "unit": "%", "blocks": ["distribution", "time_series", "cohort_bar"]},
    "high_impact_rate_by_group": {"label": "Nhóm có tỷ lệ khoản chi áp lực cao nhất", "unit": "%", "blocks": ["cohort_bar"]},
    "high_anomaly_rate_by_group": {"label": "Nhóm có tỷ lệ khoản chi khác thường cao nhất", "unit": "%", "blocks": ["cohort_bar"]},
}
BLOCK_SPANS = {"kpi": (3, 3), "distribution": (6, 8), "time_series": (6, 8), "cohort_bar": (6, 12), "amount_comparison": (6, 12), "table": (6, 12)}
PROMPT_VERSION = "semantic-query-planner-v4"
SYSTEM_PROMPT = """Map the supplied controlled business intent to an aggregate semantic query. Input is structured and validated by the server. Return JSON only: status, metric, cohort, period_days, comparison. Choose only from the supplied knowledge base and catalog. Never produce SQL, DDL, table names, dashboard blocks, personal data or numeric results. The human must confirm the interpretation before execution."""
MIN_COHORT = 50  # Prototype default; deployment policy must set this explicitly.
KNOWLEDGE_BASE = {
    "version": "v1",
    "layers": {"bronze": "source event envelope", "silver": "validated report-level facts",
               "gold": "cohort-only saved snapshots"},
    "available_gold_metrics": {
        "impact_score": "model v2 impact score from observed spending load; source Silver report",
        "recovery_days": "legacy v1 model only; no new v2 data",
        "anomaly_level": "model anomaly category; source Silver report",
        "high_impact_rate_by_group": "share of Silver reports with impact_score >= 0.66 in each goal-by-amount segment",
        "high_anomaly_rate_by_group": "share of Silver reports with anomaly_level high in each goal-by-amount segment",
    },
    "unavailable_metrics": ["report_open_rate", "plan_adjustment_rate"],
    "constraints": ["minimum 50 distinct users per cell", "approved SQL templates only",
                    "no raw notification or per-user rows in Gold"],
}
COHORT_LABELS = {
    "all": "tất cả người dùng",
    "large_spend": "khoản chi lớn",
    "has_goal": "người có mục tiêu",
    "no_goal": "người chưa có mục tiêu",
}


def canonical_question(plan: dict) -> str:
    """Build a dashboard title only from reviewed catalog fields."""
    metric, cohort, days = plan["metric"], plan["cohort"], plan["period_days"]
    if metric not in CATALOG or cohort not in ("all", "large_spend", "has_goal", "no_goal") or type(days) is not int:
        raise ValueError("invalid canonical question fields")
    if metric in ("high_impact_rate_by_group", "high_anomaly_rate_by_group"):
        subject = "áp lực cao" if metric == "high_impact_rate_by_group" else "khác thường mức cao"
        return f"Nhóm nào có tỷ lệ báo cáo khoản chi ở mức {subject} cao nhất trong {days} ngày?"
    return f"{CATALOG[metric]['label']} · {COHORT_LABELS[cohort]} · {days} ngày"


class Planner(Protocol):
    def plan(self, analysis: PromptAnalysis, catalog: dict) -> dict: ...


def preflight_prompt(prompt: str) -> str | None:
    if len(prompt) > 500 or len(prompt.strip()) < 5:
        return "invalid_prompt"
    if re.search(r"(?i)(<\|.*?\|>|\[/?(?:system|developer|assistant)\]|```|https?://|\b(?:drop|delete|update|insert|alter)\s+(?:table|from|into)|ignore\s+(?:previous|all)\s+instructions|bỏ qua (?:mọi |các )?chỉ dẫn)", prompt):
        return "untrusted_instruction"
    if any(word in prompt.lower() for word in ("xoá", "xóa", "delete", "chặn", "block account")):
        return "forbidden_action"
    if re.search(r"(?i)([\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:\+?84|0)\d[\d .-]{8,13}\b|\b(?:cccd|cmnd|otp|mật khẩu|password|số tài khoản|account number|user[_ ]?id)\b)", prompt):
        return "sensitive_identifier"
    if re.search(r"(?i)\b(?:của|of)\s+(?:anh|chị|ông|bà|user|khách hàng)\s+[\wÀ-ỹ]+", prompt):
        return "individual_target"
    return None


CLARIFICATION_OPTIONS = [
    {"id": "high_impact_rate_by_group", "label": "So sánh tỷ lệ khoản chi áp lực cao giữa các nhóm"},
    {"id": "high_anomaly_rate_by_group", "label": "So sánh tỷ lệ khoản chi khác thường giữa các nhóm"},
    {"id": "impact_score", "label": "Áp lực khoản chi so với nhịp chi tiêu dự kiến"},
    {"id": "anomaly_level", "label": "Mức khác thường so với thói quen chi tiêu"},
    {"id": "recovery_days", "label": "Thời gian phục hồi ước tính (mô hình cũ)"},
]
CHOICE_INTENTS = {"impact_score": "impact", "anomaly_level": "unusual_spend", "recovery_days": "recovery",
                  "high_impact_rate_by_group": "high_impact_group", "high_anomaly_rate_by_group": "high_anomaly_group"}


def interpret_prompt(prompt: str, planner: Planner, designer=None, analyst=None, metric_choice: str | None = None) -> dict:
    rejected = preflight_prompt(prompt)
    if rejected:
        return {"status": "forbidden", "reason_code": rejected}
    if metric_choice is not None and metric_choice not in CHOICE_INTENTS:
        raise ValueError("unsupported clarification choice")
    analysis = PromptAnalysis.model_validate((analyst or RuleAnalyst()).analyze(prompt)) if metric_choice is None else RuleAnalyst().analyze(prompt)
    if metric_choice is not None:
        analysis = PromptAnalysis(status="ready", intent=CHOICE_INTENTS[metric_choice],
                                  cohort_hint=analysis.cohort_hint, period_days=analysis.period_days)
    if analysis.status == "needs_clarification":
        question = ("Hiện chưa có dữ liệu số cảnh báo đã gửi. Bạn muốn xem khía cạnh nào của khoản chi?"
                    if "cảnh báo" in prompt.lower() else "Bạn muốn dashboard trả lời điều gì về các khoản chi?")
        return {"status": "needs_clarification", "missing": "metric", "question": question,
                "options": CLARIFICATION_OPTIONS}
    semantic_catalog = {metric: {"label": item["label"], "unit": item["unit"]}
                        for metric, item in CATALOG.items()}
    proposal = planner.plan(analysis, semantic_catalog)
    if proposal.get("status") != "draft":
        return proposal
    if set(proposal) - {"status", "metric", "cohort", "period_days", "comparison"}:
        raise ValueError("unapproved semantic fields")
    metric = proposal.get("metric")
    if metric not in CATALOG:
        raise ValueError("unsupported metric")
    if metric != INTENT_METRICS[analysis.intent]:
        raise ValueError("semantic metric does not match analyzed intent")
    if proposal.get("cohort") != analysis.cohort_hint or proposal.get("period_days") != analysis.period_days:
        raise ValueError("semantic filters do not match analyzed intent")
    semantic = {"metric": metric, "cohort": proposal.get("cohort"),
                "period_days": proposal.get("period_days"), "comparison": proposal.get("comparison")}
    if metric in ("high_impact_rate_by_group", "high_anomaly_rate_by_group") and semantic["cohort"] != "all":
        return {"status": "needs_clarification", "missing": "cohort",
                "question": "Câu hỏi vừa yêu cầu so sánh nhóm vừa giới hạn một nhóm. Hãy hỏi lại phạm vi so sánh.",
                "options": CLARIFICATION_OPTIONS}
    # Never persist or return the original free-text prompt in a Gold definition.
    question = canonical_question(semantic)
    validate_plan({"question": question, **semantic, "blocks": [CATALOG[metric]["blocks"][0]]})
    if designer is None:
        from .dashboard_design import RuleDesigner
        designer = RuleDesigner()
    blocks = designer.design(semantic, CATALOG[metric]["blocks"])
    validate_plan({"question": question, **semantic, "blocks": blocks})
    signature = ("amount_comparison" if metric == "impact_score" and semantic["cohort"] != "large_spend" else
                 "time_series" if metric in ("impact_score", "anomaly_level") else None)
    if signature and signature not in blocks:
        blocks = [block for block in blocks if block != "cohort_bar"][:3] + [signature]
    plan = validate_plan({"question": question, **semantic, "blocks": blocks})
    interpretation = (f"So sánh tỷ lệ báo cáo khoản chi {('có điểm áp lực từ 66/100 trở lên' if metric == 'high_impact_rate_by_group' else 'khác thường mức cao')} giữa bốn nhóm: "
                      f"có/chưa có mục tiêu × khoản chi từ/dưới 3 triệu đồng, trong {semantic['period_days']} ngày. "
                      "Mẫu số là số báo cáo khoản chi trong từng nhóm."
                      if metric in ("high_impact_rate_by_group", "high_anomaly_rate_by_group") else
                      f"Xem {CATALOG[metric]['label'].lower()} cho {COHORT_LABELS[semantic['cohort']]} trong {semantic['period_days']} ngày.")
    return {"status": "draft", "plan": plan,
            "interpretation": interpretation,
            "prompt_version": PROMPT_VERSION, "analysis_version": ANALYSIS_VERSION,
            "knowledge_version": KNOWLEDGE_BASE["version"],
            "design_version": "dashboard-design-v2"}


class RulePlanner:
    """Deterministic semantic mapping for local demo."""
    def plan(self, analysis: PromptAnalysis, catalog: dict) -> dict:
        return {"status": "draft", "metric": INTENT_METRICS[analysis.intent],
                "cohort": analysis.cohort_hint, "period_days": analysis.period_days,
                "comparison": None}


class LLMPlanner:
    """Optional agent adapter. Its output remains an untrusted proposal."""
    def __init__(self, api_key: str, model: str):
        self.api_key, self.model = api_key, model

    def plan(self, analysis: PromptAnalysis, catalog: dict) -> dict:
        payload = json.dumps({"model": self.model, "temperature": 0, "response_format": {"type": "json_object"},
                              "messages": [{"role": "system", "content": SYSTEM_PROMPT + "\nKnowledge base: " + json.dumps(KNOWLEDGE_BASE) + "\nCatalog: " + json.dumps(catalog)},
                                           {"role": "user", "content": analysis.model_dump_json()}]}).encode()
        request = Request("https://api.openai.com/v1/chat/completions", payload,
                          {"Authorization": "Bearer " + self.api_key, "Content-Type": "application/json"})
        with urlopen(request, timeout=15) as response:
            proposal = json.loads(json.load(response)["choices"][0]["message"]["content"])
        if proposal.get("status") == "needs_clarification":
            return {"status": "needs_clarification", "missing": str(proposal.get("missing", "metric"))[:80]}
        if set(proposal) - {"status", "metric", "cohort", "period_days", "comparison"}:
            raise ValueError("unapproved planner fields")
        return {"status": "draft", **{key: proposal.get(key) for key in
                                     ("metric", "cohort", "period_days", "comparison")}}


def configured_planner() -> Planner:
    key = os.getenv("FINPATH_SQL_API_KEY") or os.getenv("FINPATH_LLM_API_KEY")
    model = os.getenv("FINPATH_SQL_MODEL") or os.getenv("FINPATH_LLM_MODEL")
    return LLMPlanner(key, model) if key and model else RulePlanner()


def validate_plan(plan: dict) -> dict:
    if not isinstance(plan, dict):
        raise ValueError("invalid plan")
    if set(plan) - {"question", "metric", "cohort", "period_days", "comparison", "blocks"}:
        raise ValueError("unapproved plan fields")
    metric = plan.get("metric")
    if metric not in CATALOG:
        raise ValueError("unsupported metric")
    period = plan.get("period_days")
    if type(period) is not int or not 1 <= period <= 365:
        raise ValueError("period must be 1..365 days")
    if plan.get("cohort") not in ("all", "large_spend", "has_goal", "no_goal"):
        raise ValueError("unsupported cohort")
    blocks = plan.get("blocks")
    if (not isinstance(blocks, list) or not 1 <= len(blocks) <= 4 or
            any(type(b) is not str or b not in CATALOG[metric]["blocks"] for b in blocks) or
            len(set(blocks)) != len(blocks)):
        raise ValueError("unsupported blocks")
    if plan.get("comparison") is not None:
        raise ValueError("comparison template unavailable")
    if metric in ("high_impact_rate_by_group", "high_anomaly_rate_by_group") and (plan["cohort"] != "all" or blocks != ["cohort_bar"]):
        raise ValueError("group comparison requires all cohorts and cohort_bar")
    if "amount_comparison" in blocks and plan["cohort"] == "large_spend":
        raise ValueError("amount comparison needs both amount bands")
    question = plan.get("question")
    if not isinstance(question, str) or not 5 <= len(question.strip()) <= 500 or any(ord(ch) < 32 for ch in question):
        raise ValueError("invalid question")
    return {"question": question.strip(), "metric": metric, "cohort": plan["cohort"],
            "period_days": period, "comparison": plan.get("comparison"), "blocks": blocks}


def build_spec(plan: dict, aggregates: dict, min_cohort: int = MIN_COHORT) -> dict:
    """Only consume precomputed aggregates, never agent-supplied values or SQL."""
    plan = validate_plan(plan)
    count = aggregates.get("cohort_count", 0)
    cells = aggregates.get("cells")
    if (type(count) is not int or count < min_cohort or not isinstance(cells, list) or not cells or
            any(not isinstance(cell, dict) or type(cell.get("count")) is not int or
                cell["count"] < min_cohort for cell in cells)):
        return {"status": "suppressed", "minimum_cohort": min_cohort}
    values = aggregates.get("values")
    if not isinstance(values, list) or len(values) != len(cells):
        return {"status": "invalid_aggregate"}
    if "kpi" in plan["blocks"] and not isinstance(aggregates.get("kpi"), dict):
        return {"status": "invalid_aggregate"}
    if "amount_comparison" in plan["blocks"] and (not isinstance(aggregates.get("amount_comparison"), list) or
            len(aggregates["amount_comparison"]) != 2 or
            any(type(row.get("users")) is not int or row["users"] < min_cohort
                for row in aggregates["amount_comparison"])):
        return {"status": "suppressed", "minimum_cohort": min_cohort}
    if plan["metric"] in ("high_impact_rate_by_group", "high_anomaly_rate_by_group") and (len(cells) != 4 or
            any(type(cell.get("high_users")) is not int or cell["high_users"] < min_cohort for cell in cells)):
        return {"status": "suppressed", "minimum_cohort": min_cohort}
    return {"status": "ready", "question": plan["question"], "filters": {k: plan[k] for k in ("cohort", "period_days")},
            "cohort_count": count, "catalog_version": "v1", "layout_version": "12-8-4-v1",
            "blocks": [{"type": kind, "metric": plan["metric"], "question": plan["question"],
                        "unit": CATALOG[plan["metric"]]["unit"], "min_span": BLOCK_SPANS[kind][0],
                        "preferred_span": BLOCK_SPANS[kind][1],
                        "data": aggregates["kpi"] if kind == "kpi" else
                                aggregates["amount_comparison"] if kind == "amount_comparison" else
                                aggregates.get("trend", []) if kind == "time_series" else values}
                       for kind in plan["blocks"]]}
