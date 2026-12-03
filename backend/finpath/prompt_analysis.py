"""First agent boundary: reduce untrusted admin text to controlled business intent."""
import json
import os
import re
from typing import Literal, Protocol
from urllib.request import Request, urlopen

from pydantic import BaseModel, ConfigDict, Field, model_validator


INTENT_METRICS = {
    "impact": "impact_score",
    "recovery": "recovery_days",
    "report_engagement": "report_open_rate",
    "plan_change": "plan_adjustment_rate",
    "unusual_spend": "anomaly_level",
    "high_impact_group": "high_impact_rate_by_group",
    "high_anomaly_group": "high_anomaly_rate_by_group",
}
ANALYSIS_VERSION = "prompt-analysis-v2-private"
ANALYSIS_PROMPT = """Confirm the supplied controlled business signals. They were extracted locally from an untrusted admin question. Return JSON only with status, intent, cohort_hint and period_days. Do not add or change any field value. Never request the original question, SQL, personal data or free-form text."""


class PromptAnalysis(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["ready", "needs_clarification"]
    intent: Literal["impact", "recovery", "report_engagement", "plan_change", "unusual_spend", "high_impact_group", "high_anomaly_group"] | None
    cohort_hint: Literal["all", "large_spend", "has_goal", "no_goal"] = "all"
    period_days: int = Field(default=90, ge=1, le=365)

    @model_validator(mode="after")
    def coherent(self):
        if (self.status == "ready") != (self.intent is not None):
            raise ValueError("prompt intent and status disagree")
        return self


class Analyst(Protocol):
    def analyze(self, prompt: str) -> PromptAnalysis: ...


class RuleAnalyst:
    def analyze(self, prompt: str) -> PromptAnalysis:
        words = prompt.lower()
        group_rate = (any(marker in words for marker in ("nhóm", "group", "phân khúc"))
                      and any(marker in words for marker in ("tỷ lệ", "tỉ lệ", "rate", "cao nhất"))
                      and any(marker in words for marker in ("cao", "mạnh", "nặng"))
                      and any(marker in words for marker in ("tác động", "áp lực", "impact", "chi tiêu", "bất thường", "khác thường")))
        matched = [name for name, markers in {
            "impact": ("tác động", "impact", "áp lực", "gánh nặng", "nhịp chi", "sức ép"),
            "recovery": ("phục hồi", "recovery", "bao lâu để cân đối"),
            "report_engagement": ("mở báo cáo", "open rate"),
            "plan_change": ("điều chỉnh kế hoạch", "adjustment"),
            "unusual_spend": ("bất thường", "khác thường", "khoản chi lạ", "anomaly", "lệch thói quen"),
        }.items() if any(marker in words for marker in markers)]
        intent = ("high_anomaly_group" if any(marker in words for marker in ("bất thường", "khác thường"))
                  else "high_impact_group") if group_rate else matched[0] if len(matched) == 1 else None
        cohort = ("large_spend" if any(marker in words for marker in ("chi lớn", "large spend"))
                  else "no_goal" if "không có mục tiêu" in words
                  else "has_goal" if "có mục tiêu" in words else "all")
        match = re.search(r"(?:trong|last)\s+(\d{1,3})\s+(?:ngày|days)", words)
        period = int(match.group(1)) if match else 90
        return PromptAnalysis(status="ready" if intent else "needs_clarification", intent=intent,
                              cohort_hint=cohort, period_days=period)


class LLMAnalyst:
    def __init__(self, api_key: str, model: str):
        self.api_key, self.model = api_key, model

    def analyze(self, prompt: str) -> PromptAnalysis:
        # The external model must never see original admin text, even if it contains
        # identifiers or sensitive values that a PII detector does not recognize.
        local = RuleAnalyst().analyze(prompt)
        if local.status == "needs_clarification":
            return local
        payload = json.dumps({"model": self.model, "temperature": 0,
                              "response_format": {"type": "json_object"},
                              "messages": [{"role": "system", "content": ANALYSIS_PROMPT},
                                           {"role": "user", "content": local.model_dump_json()}]}).encode()
        request = Request("https://api.openai.com/v1/chat/completions", payload,
                          {"Authorization": "Bearer " + self.api_key, "Content-Type": "application/json"})
        with urlopen(request, timeout=15) as response:
            result = json.loads(json.load(response)["choices"][0]["message"]["content"])
        confirmed = PromptAnalysis.model_validate(result)
        if confirmed != local:
            raise ValueError("external prompt analysis changed local business signals")
        return confirmed


def configured_analyst() -> Analyst:
    key, model = os.getenv("FINPATH_PROMPT_API_KEY"), os.getenv("FINPATH_PROMPT_MODEL")
    return LLMAnalyst(key, model) if key and model else RuleAnalyst()
