"""Choose dashboard blocks from a validated semantic query, never from raw admin text."""
import json
import os
from typing import Protocol
from urllib.request import Request, urlopen


DESIGN_PROMPT = """Choose 1 to 4 ordered dashboard block types that answer the supplied aggregate question. Return JSON with exactly one key, blocks. Use only allowed_blocks. Do not include SQL, data, numeric results, HTML, CSS or free-form text. Input contains only server-validated semantic fields, never the raw admin prompt."""


class Designer(Protocol):
    def design(self, semantic: dict, allowed_blocks: list[str]) -> list[str]: ...


class RuleDesigner:
    def design(self, semantic: dict, allowed_blocks: list[str]) -> list[str]:
        if semantic["metric"] in ("high_impact_rate_by_group", "high_anomaly_rate_by_group"):
            return ["cohort_bar"]
        if semantic["metric"] == "impact_score":
            trailing = "amount_comparison" if semantic["cohort"] in ("all", "has_goal", "no_goal") else "time_series"
            return ["distribution", "kpi", trailing]
        if semantic["metric"] == "anomaly_level":
            return ["distribution", "time_series"]
        return [block for block in ("distribution", "kpi") if block in allowed_blocks]


class LLMDesigner:
    def __init__(self, api_key: str, model: str):
        self.api_key, self.model = api_key, model

    def design(self, semantic: dict, allowed_blocks: list[str]) -> list[str]:
        payload = json.dumps({"model": self.model, "temperature": 0,
                              "response_format": {"type": "json_object"},
                              "messages": [{"role": "system", "content": DESIGN_PROMPT},
                                           {"role": "user", "content": json.dumps({
                                               "semantic": semantic, "allowed_blocks": allowed_blocks})}]}).encode()
        request = Request("https://api.openai.com/v1/chat/completions", payload,
                          {"Authorization": "Bearer " + self.api_key, "Content-Type": "application/json"})
        with urlopen(request, timeout=15) as response:
            result = json.loads(json.load(response)["choices"][0]["message"]["content"])
        if not isinstance(result, dict) or set(result) != {"blocks"} or not isinstance(result["blocks"], list):
            raise ValueError("unapproved dashboard design fields")
        return result["blocks"]


def configured_designer() -> Designer:
    key, model = os.getenv("FINPATH_DESIGN_API_KEY"), os.getenv("FINPATH_DESIGN_MODEL")
    return LLMDesigner(key, model) if key and model else RuleDesigner()
