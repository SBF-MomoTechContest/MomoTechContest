from __future__ import annotations

import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal

import joblib
import numpy as np
import pandas as pd

from .anomaly import build_anomaly_frame
from .conformal import _predict_scores, conformal_pvalues
from .forecast import (
    HORIZONS,
    QUANTILES,
    build_forecast_feature_row,
    signed_expm1,
)
from .impact import add_counterfactual_impact
from .plan import build_action_plan
from .policy import AlertPolicyConfig, decide_alert


@dataclass(frozen=True)
class ServingPaths:
    behavior_bundle: Path
    forecast_bundle: Path


def _coverage(history_count: int, span_days: int) -> str:
    if history_count >= 100 and span_days >= 90:
        return "high"
    if history_count >= 50 and span_days >= 60:
        return "medium"
    return "low"


def _normalize_history(history: pd.DataFrame) -> pd.DataFrame:
    frame = history.copy()
    if frame.empty and not set(frame.columns):
        return pd.DataFrame(columns=["date", "amount", "direction", "customer_id"])
    if "date" not in frame and "occurred_at" in frame:
        frame["date"] = frame["occurred_at"]
    required = {"date", "amount", "direction"}
    missing = required.difference(frame.columns)
    if missing:
        raise ValueError(f"History missing columns: {sorted(missing)}")
    frame["date"] = pd.to_datetime(frame["date"], errors="raise")
    frame = frame.loc[frame["direction"].isin(["in", "out"])].copy()
    frame["customer_id"] = 0
    return frame.sort_values("date", kind="stable").reset_index(drop=True)


class FinPathModelService:
    model_version = "finpath-ml-v3"
    feature_version = "direction-history-v2"

    def __init__(
        self,
        paths: ServingPaths,
        policy_config: AlertPolicyConfig = AlertPolicyConfig(),
    ) -> None:
        self.behavior_bundle = joblib.load(paths.behavior_bundle)
        self.forecast_bundle = joblib.load(paths.forecast_bundle)
        self.policy_config = policy_config

    def _score_behavior(
        self, history: pd.DataFrame, candidate: dict[str, Any]
    ) -> dict[str, Any] | None:
        minimum = int(self.behavior_bundle["min_history"])
        if len(history) < minimum:
            return None
        candidate_row = pd.DataFrame(
            [
                {
                    "customer_id": 0,
                    "date": pd.Timestamp(candidate["occurred_at"]),
                    "amount": float(candidate["amount"]),
                    "direction": candidate["direction"],
                }
            ]
        )
        frame = build_anomaly_frame(
            pd.concat([history, candidate_row], ignore_index=True),
            min_history=minimum,
        )
        current = frame.iloc[[-1]].copy()
        scores, q50, q95 = _predict_scores(
            current,
            self.behavior_bundle["median_model"],
            self.behavior_bundle["upper_model"],
        )
        pvalue = float(
            conformal_pvalues(self.behavior_bundle["calibrator"], current, scores)[0]
        )
        if pvalue <= 0.01:
            level = "strong_difference"
        elif pvalue <= 0.05:
            level = "noticeable_difference"
        else:
            level = "usual_range"
        q50_amount = float(np.expm1(q50[0]).clip(min=0))
        q95_amount = float(np.expm1(q95[0]).clip(min=0))
        return {
            "pvalue": pvalue,
            "personal_extremeness_percentile": round((1 - pvalue) * 100),
            "level": level,
            "expected_median_amount": round(q50_amount),
            "expected_upper_amount": round(q95_amount),
            "reason_code": (
                "AMOUNT_ABOVE_PERSONAL_EXPECTED_RANGE"
                if float(candidate["amount"]) > q95_amount
                else "AMOUNT_WITHIN_PERSONAL_EXPECTED_RANGE"
            ),
        }

    def _score_forecast(
        self, history: pd.DataFrame, cutoff: pd.Timestamp
    ) -> dict[str, float]:
        feature_row = build_forecast_feature_row(history, cutoff)
        features = self.forecast_bundle["features"]
        if list(feature_row[features].columns) != list(features):
            raise ValueError("Forecast feature contract mismatch")
        output: dict[str, float] = {}
        for target_kind in self.forecast_bundle["target_kinds"]:
            for horizon in HORIZONS:
                raw = {}
                for quantile in QUANTILES:
                    key = f"{target_kind}_h{horizon}_q{int(quantile * 100)}"
                    raw[quantile] = float(
                        self.forecast_bundle["models"][key].predict(
                            feature_row[features]
                        )[0]
                    )
                calibration = self.forecast_bundle["calibration"][
                    f"{target_kind}_{horizon}"
                ]
                transformed = {
                    "q10": min(raw[0.10], raw[0.90])
                    - calibration["interval_offset"],
                    "q50": raw[0.50] + calibration["median_offset"],
                    "q90": max(raw[0.10], raw[0.90])
                    + calibration["interval_offset"],
                }
                for name, value in transformed.items():
                    amount = float(signed_expm1(np.array([value]))[0])
                    if target_kind == "outflow":
                        amount = max(amount, 0.0)
                    output[f"{name}_{target_kind}_{horizon}"] = amount
        return output

    def analyze(
        self,
        *,
        history: pd.DataFrame,
        candidate: dict[str, Any],
        kind: Literal["actual", "hypothetical"],
    ) -> dict[str, Any]:
        started = time.perf_counter()
        history = _normalize_history(history)
        cutoff = pd.Timestamp(candidate["occurred_at"])
        history = history.loc[history["date"] < cutoff].copy()
        span_days = (
            int((cutoff - history["date"].min()).days) if not history.empty else 0
        )
        coverage = _coverage(len(history), span_days)
        behavior = self._score_behavior(history, candidate)

        forecast: dict[str, float] | None = None
        impact: dict[str, Any] | None = None
        action_plan: dict[str, Any] | None = None
        if len(history) >= 20 and span_days >= 60:
            forecast = self._score_forecast(history, cutoff)
            impact_input = pd.DataFrame(
                [
                    {
                        **forecast,
                        "candidate_outflow": (
                            float(candidate["amount"])
                            if candidate["direction"] == "out"
                            else 0.0
                        ),
                    }
                ]
            )
            impact_row = add_counterfactual_impact(impact_input).iloc[0]
            impact = {
                "score": float(impact_row["impact_score"]),
                "spending_load_share": {
                    str(horizon): float(
                        impact_row[f"spending_load_share_{horizon}"]
                    )
                    for horizon in HORIZONS
                },
                "equivalent_spending_days": float(
                    impact_row["equivalent_spending_days"]
                ),
                "reference_adjustment_per_day_30": round(
                    float(impact_row["adjustment_per_day_30"])
                ),
            }
            if candidate["direction"] == "out":
                action_plan = build_action_plan(
                    amount=float(candidate["amount"]),
                    expected_outflow_30d=forecast["q50_outflow_30"],
                    impact_score=impact["score"],
                )

        decision = decide_alert(
            kind=kind,
            impact_score=None if impact is None else impact["score"],
            spending_load_share_7d=(
                None if impact is None else impact["spending_load_share"]["7"]
            ),
            behavior_level=None if behavior is None else behavior["level"],
            history_count=len(history),
            parse_confidence=float(candidate.get("parse_confidence", 1.0)),
            config=self.policy_config,
        )
        return {
            "schema_version": "2.0",
            "model_version": self.model_version,
            "feature_version": self.feature_version,
            "kind": kind,
            "status": decision["status"],
            "coverage_level": coverage,
            "observed_transaction_count": len(history),
            "observation_span_days": span_days,
            "behavior": behavior,
            "forecast": forecast,
            "impact": impact,
            "alert_decision": decision,
            "action_plan": action_plan,
            "limitations": [
                "Không sử dụng số dư tài khoản.",
                "Chỉ phản ánh các giao dịch được quan sát và có chiều tiền rõ ràng.",
                "Mức bù là phép tính tham chiếu, không phải yêu cầu tài chính.",
            ],
            "latency_ms": (time.perf_counter() - started) * 1000,
        }
