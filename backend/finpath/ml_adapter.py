"""Adapter from the backend boundary to locally loaded FinPath ML artifacts."""
from __future__ import annotations

import os
import hashlib
import json
from datetime import timezone
from pathlib import Path

from .ml import ModelRequest, ModelResponse, UnconfiguredModelClient


class LocalArtifactModelClient:
    def __init__(self, behavior_bundle: Path, forecast_bundle: Path):
        try:
            from finpath_ml.serving import FinPathModelService, ServingPaths
        except ImportError as exc:
            raise RuntimeError(
                "finpath-ml is not installed; install both ./ml and ./backend"
            ) from exc
        self.service = FinPathModelService(
            ServingPaths(
                behavior_bundle=behavior_bundle,
                forecast_bundle=forecast_bundle,
            )
        )

    def analyze(self, request: ModelRequest) -> ModelResponse:
        import pandas as pd

        history = pd.DataFrame(
            [
                {
                    "amount": item.amount,
                    "direction": item.direction,
                    "occurred_at": item.occurred_at.astimezone(timezone.utc),
                }
                for item in request.history
            ],
            columns=["amount", "direction", "occurred_at"],
        )
        candidate = {
            "amount": request.candidate.amount,
            "direction": request.candidate.direction,
            "occurred_at": request.candidate.occurred_at.astimezone(timezone.utc),
            "parse_confidence": request.candidate.parse_confidence,
        }
        raw = self.service.analyze(
            history=history,
            candidate=candidate,
            kind=request.kind,
        )
        behavior = raw["behavior"]
        impact = raw["impact"]
        decision = raw["alert_decision"]
        plan = raw["action_plan"]
        anomaly_level = None
        personal_percentile = None
        if behavior:
            anomaly_level = {
                "usual_range": "low",
                "noticeable_difference": "medium",
                "strong_difference": "high",
            }[behavior["level"]]
            personal_percentile = behavior["personal_extremeness_percentile"]

        behavior_payload = None if behavior is None else behavior
        impact_payload = None
        if impact is not None:
            impact_payload = {
                **impact,
                "spending_load_share": {
                    "day_7": impact["spending_load_share"]["7"],
                    "day_14": impact["spending_load_share"]["14"],
                    "day_30": impact["spending_load_share"]["30"],
                },
            }
        alert_payload = {
            key: decision[key]
            for key in (
                "policy_version",
                "delivery",
                "should_alert",
                "severity",
                "reason_codes",
                "behavior_used_as_hard_gate",
            )
        }
        plan_payload = None
        if plan is not None:
            plan_payload = {
                key: plan[key]
                for key in (
                    "plan_version",
                    "primary_horizon_days",
                    "reference_adjustment_per_day",
                    "alternatives",
                    "observed_daily_spending_cadence",
                    "reason_code",
                )
            }
        reason_codes = list(dict.fromkeys(
            decision["reason_codes"]
            + ([] if behavior is None else [behavior["reason_code"]])
        ))
        return ModelResponse(
            schema_version="2.0",
            request_id=request.request_id,
            model_version=raw["model_version"],
            feature_version=raw["feature_version"],
            status=raw["status"],
            anomaly_level=anomaly_level,
            personal_percentile=personal_percentile,
            data_window_days=request.observation_window_days,
            observed_transaction_count=len(request.history),
            coverage_level=raw["coverage_level"],
            reason_codes=reason_codes,
            behavior=behavior_payload,
            impact=impact_payload,
            alert_decision=alert_payload,
            action_plan=plan_payload,
            latency_ms=raw["latency_ms"],
        )


def configured_model_client():
    if os.getenv("FINPATH_ML_ENABLED", "0").strip().lower() not in {"1", "true", "yes"}:
        return UnconfiguredModelClient()
    repository = Path(__file__).resolve().parents[2]
    def repository_path(value: str | Path) -> Path:
        path = Path(value)
        return path if path.is_absolute() else repository / path

    model_dir = os.getenv("FINPATH_MODEL_DIR")
    if model_dir:
        serving_dir = repository_path(model_dir)
    elif (repository / "deploy" / "model_artifacts" / "manifest.json").is_file():
        serving_dir = repository / "deploy" / "model_artifacts"
    else:
        serving_dir = None
    default_behavior = serving_dir / "behavior.joblib" if serving_dir else repository / "ml" / "artifacts" / "v1_behavior_direction" / "final_conformal_bundle.joblib"
    default_forecast = serving_dir / "forecast.joblib" if serving_dir else repository / "ml" / "artifacts" / "v2_forecast" / "forecast_bundle.joblib"
    behavior = repository_path(
        os.getenv(
            "FINPATH_BEHAVIOR_MODEL_PATH",
            default_behavior,
        )
    )
    forecast = repository_path(
        os.getenv(
            "FINPATH_FORECAST_MODEL_PATH",
            default_forecast,
        )
    )
    missing = [str(path) for path in (behavior, forecast) if not path.is_file()]
    if missing:
        raise RuntimeError("Missing FinPath ML artifacts: " + ", ".join(missing))
    manifest_path = os.getenv("FINPATH_MODEL_MANIFEST_PATH")
    if not manifest_path and serving_dir:
        candidate_manifest = serving_dir / "manifest.json"
        manifest_path = str(candidate_manifest) if candidate_manifest.is_file() else None
    if manifest_path:
        manifest = json.loads(repository_path(manifest_path).read_text(encoding="utf-8"))
        for name, path in (("behavior.joblib", behavior), ("forecast.joblib", forecast)):
            expected = manifest.get("files", {}).get(name, {}).get("sha256")
            if not isinstance(expected, str) or len(expected) != 64:
                raise RuntimeError(f"Model manifest missing valid checksum for {name}")
            digest = hashlib.sha256()
            with path.open("rb") as handle:
                for chunk in iter(lambda: handle.read(1024 * 1024), b""):
                    digest.update(chunk)
            if digest.hexdigest() != expected:
                raise RuntimeError(f"Model checksum mismatch for {name}")
    return LocalArtifactModelClient(behavior, forecast)
