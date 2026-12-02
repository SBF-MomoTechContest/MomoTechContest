"""Structured agent plan, semantic catalog and safe dashboard spec."""
import json
import os
from typing import Protocol
from urllib.request import Request, urlopen

CATALOG = {
    "recovery_days": {"label": "Thời gian phục hồi", "unit": "ngày", "blocks": ["distribution", "kpi", "cohort_bar"]},
    "report_open_rate": {"label": "Tỷ lệ mở báo cáo", "unit": "%", "blocks": ["kpi", "time_series"]},
    "plan_adjustment_rate": {"label": "Tỷ lệ điều chỉnh kế hoạch", "unit": "%", "blocks": ["kpi", "time_series"]},
    "anomaly_level": {"label": "Mức bất thường", "unit": "%", "blocks": ["distribution", "cohort_bar"]},
}
BLOCK_SPANS = {"kpi": (3, 3), "distribution": (6, 8), "time_series": (6, 8), "cohort_bar": (6, 12), "table": (6, 12)}
SYSTEM_PROMPT = """You plan aggregate fintech dashboards. Return JSON only with keys question, metric, cohort, period_days, comparison, and blocks. Select a metric from the supplied catalog. Describe the business question and which visual answers each part. Never produce SQL, person-level data, numbers, or actions on accounts. If ambiguous, return a missing field for human clarification. The human must confirm the interpretation before execution."""
MIN_COHORT = 50  # Prototype default; deployment policy must set this explicitly.


class Planner(Protocol):
    def plan(self, prompt: str, catalog: dict) -> dict: ...


class RulePlanner:
    """Deterministic local adapter for demo; replace with a schema-validated LLM adapter."""
    def plan(self, prompt: str, catalog: dict) -> dict:
        p = prompt.lower()
        if any(word in p for word in ("xoá", "xóa", "delete", "chặn", "block account")):
            return {"status": "forbidden", "message": "Dashboard chỉ đọc số liệu tổng hợp."}
        metric = next((key for key, words in {
            "recovery_days": ("phục hồi", "recovery"),
            "report_open_rate": ("mở báo cáo", "open rate"),
            "plan_adjustment_rate": ("điều chỉnh kế hoạch", "adjustment"),
            "anomaly_level": ("bất thường", "anomaly"),
        }.items() if any(word in p for word in words)), None)
        if metric is None:
            return {"status": "needs_clarification", "missing": "metric", "options": list(catalog)}
        blocks = catalog[metric]["blocks"][:3]
        return {"status": "draft", "question": prompt.strip(), "metric": metric, "cohort": "all",
                "period_days": 90, "comparison": None, "blocks": blocks,
                "interpretation": f"Xem {catalog[metric]['label'].lower()} cho nhóm tất cả trong 90 ngày gần nhất."}


class LLMPlanner:
    """Optional agent adapter. Its output remains an untrusted proposal."""
    def __init__(self, api_key: str, model: str):
        self.api_key, self.model = api_key, model

    def plan(self, prompt: str, catalog: dict) -> dict:
        payload = json.dumps({"model": self.model, "temperature": 0, "response_format": {"type": "json_object"},
                              "messages": [{"role": "system", "content": SYSTEM_PROMPT + "\nCatalog: " + json.dumps(catalog)},
                                           {"role": "user", "content": prompt}]}).encode()
        request = Request("https://api.openai.com/v1/chat/completions", payload,
                          {"Authorization": "Bearer " + self.api_key, "Content-Type": "application/json"})
        with urlopen(request, timeout=15) as response:
            proposal = json.loads(json.load(response)["choices"][0]["message"]["content"])
        if proposal.get("status") == "needs_clarification":
            return {"status": "needs_clarification", "missing": str(proposal.get("missing", "metric"))[:80]}
        validated = validate_plan(proposal)
        return {"status": "draft", **validated,
                "interpretation": str(proposal.get("interpretation", validated["question"]))[:500]}


def configured_planner() -> Planner:
    key = os.getenv("FINPATH_LLM_API_KEY")
    model = os.getenv("FINPATH_LLM_MODEL")
    return LLMPlanner(key, model) if key and model else RulePlanner()


def validate_plan(plan: dict) -> dict:
    metric = plan.get("metric")
    if metric not in CATALOG:
        raise ValueError("unsupported metric")
    period = plan.get("period_days")
    if type(period) is not int or not 1 <= period <= 365:
        raise ValueError("period must be 1..365 days")
    if plan.get("cohort") not in ("all", "large_spend", "has_goal", "no_goal"):
        raise ValueError("unsupported cohort")
    blocks = plan.get("blocks")
    if not isinstance(blocks, list) or not 1 <= len(blocks) <= 4 or any(b not in CATALOG[metric]["blocks"] for b in blocks):
        raise ValueError("unsupported blocks")
    return {"question": str(plan.get("question", ""))[:500], "metric": metric, "cohort": plan["cohort"],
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
    return {"status": "ready", "question": plan["question"], "filters": {k: plan[k] for k in ("cohort", "period_days")},
            "cohort_count": count, "catalog_version": "v1", "layout_version": "12-8-4-v1",
            "blocks": [{"type": kind, "metric": plan["metric"], "question": plan["question"],
                        "unit": CATALOG[plan["metric"]]["unit"], "min_span": BLOCK_SPANS[kind][0],
                        "preferred_span": BLOCK_SPANS[kind][1], "data": values}
                       for kind in plan["blocks"]]}
