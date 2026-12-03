from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from .forecast import HORIZONS


@dataclass(frozen=True)
class ImpactPaths:
    forecast_predictions: Path
    output_dir: Path
    behavior_predictions: Path | None = None


def quantile_cdf(
    threshold: np.ndarray | pd.Series | float,
    q10: np.ndarray | pd.Series,
    q50: np.ndarray | pd.Series,
    q90: np.ndarray | pd.Series,
) -> np.ndarray:
    """Approximate a CDF from three quantiles without assuming normality."""
    x = np.asarray(threshold, dtype="float64")
    quantiles = np.sort(
        np.column_stack(
            [
                np.asarray(q10, dtype="float64"),
                np.asarray(q50, dtype="float64"),
                np.asarray(q90, dtype="float64"),
            ]
        ),
        axis=1,
    )
    low, median, high = quantiles.T
    x = np.broadcast_to(x, low.shape)
    low_scale = np.maximum(median - low, 1.0)
    high_scale = np.maximum(high - median, 1.0)

    result = np.empty_like(low)
    below = x <= low
    low_mid = (x > low) & (x <= median)
    high_mid = (x > median) & (x <= high)
    above = x > high
    result[below] = 0.10 * np.exp((x[below] - low[below]) / low_scale[below])
    result[low_mid] = 0.10 + 0.40 * (
        (x[low_mid] - low[low_mid]) / low_scale[low_mid]
    )
    result[high_mid] = 0.50 + 0.40 * (
        (x[high_mid] - median[high_mid]) / high_scale[high_mid]
    )
    result[above] = 1.0 - 0.10 * np.exp(
        -(x[above] - high[above]) / high_scale[above]
    )
    return np.clip(result, 0.0, 1.0)


def _first_supported_horizon(frame: pd.DataFrame, quantile: str) -> np.ndarray:
    amount = frame["candidate_outflow"].to_numpy(dtype="float64")
    result = np.full(len(frame), 31, dtype="int16")
    for horizon in reversed(HORIZONS):
        supported = frame[f"{quantile}_net_{horizon}"].to_numpy() >= amount
        result[supported] = horizon
    return result


def add_counterfactual_impact(predictions: pd.DataFrame) -> pd.DataFrame:
    """Compare the same forecast with and without the candidate outflow.

    This is an accounting scenario, not a causal claim that the transaction
    changes the user's later behaviour.
    """
    frame = predictions.copy()
    amount = frame["candidate_outflow"].clip(lower=0).to_numpy(dtype="float64")
    pressure_deltas: list[str] = []
    for horizon in HORIZONS:
        q10 = frame[f"q10_net_{horizon}"].to_numpy()
        q50 = frame[f"q50_net_{horizon}"].to_numpy()
        q90 = frame[f"q90_net_{horizon}"].to_numpy()
        baseline = quantile_cdf(0.0, q10, q50, q90)
        after = quantile_cdf(amount, q10, q50, q90)
        delta_name = f"pressure_delta_{horizon}"
        frame[f"pressure_before_{horizon}"] = baseline
        frame[f"pressure_after_{horizon}"] = after
        frame[delta_name] = np.clip(after - baseline, 0.0, 1.0)
        pressure_deltas.append(delta_name)

    frame["max_pressure_delta"] = frame[pressure_deltas].max(axis=1)
    frame["mean_pressure_delta"] = frame[pressure_deltas].mean(axis=1)

    # Primary impact is relative to the user's forecast spending cadence.  It
    # remains valid without account balances and is not distorted by unknown
    # transfer direction in the public training data.
    load_columns: list[str] = []
    for horizon in HORIZONS:
        expected = frame[f"q50_outflow_{horizon}"].clip(lower=0)
        name = f"spending_load_share_{horizon}"
        frame[name] = amount / np.maximum(amount + expected.to_numpy(), 1.0)
        frame[f"expected_spend_increase_ratio_{horizon}"] = amount / np.maximum(
            expected.to_numpy(), 1.0
        )
        load_columns.append(name)
    frame["impact_score"] = (
        0.50 * frame[load_columns[0]]
        + 0.30 * frame[load_columns[1]]
        + 0.20 * frame[load_columns[2]]
    )
    typical_daily_spend = frame["q50_outflow_30"].clip(lower=0).to_numpy() / 30
    frame["equivalent_spending_days"] = amount / np.maximum(typical_daily_spend, 1.0)
    frame["adjustment_per_day_30"] = amount / 30
    return frame


def add_realized_materiality(frame: pd.DataFrame) -> pd.DataFrame:
    result = frame.copy()
    amount = result["candidate_outflow"].clip(lower=1.0)
    components = []
    for horizon in HORIZONS:
        future_outflow = result[f"actual_outflow_{horizon}"].clip(lower=0)
        ratio = (amount / (amount + future_outflow).clip(lower=1.0)).clip(0, 1)
        result[f"realized_spending_load_share_{horizon}"] = ratio
        components.append(ratio)
    result["realized_materiality"] = (
        0.50 * components[0] + 0.30 * components[1] + 0.20 * components[2]
    )
    return result


def _top_k_mask(values: pd.Series, rate: float) -> np.ndarray:
    count = max(1, int(np.ceil(len(values) * rate)))
    order = np.argsort(-values.to_numpy(), kind="stable")
    selected = np.zeros(len(values), dtype=bool)
    selected[order[:count]] = True
    return selected


def _policy_metrics(labels: np.ndarray, alerts: np.ndarray) -> dict[str, float]:
    true_positive = int((labels & alerts).sum())
    precision = true_positive / max(int(alerts.sum()), 1)
    recall = true_positive / max(int(labels.sum()), 1)
    prevalence = float(labels.mean())
    return {
        "alert_rate": float(alerts.mean()),
        "precision": float(precision),
        "recall": float(recall),
        "lift_vs_random": float(precision / prevalence) if prevalence else 0.0,
    }


def _bootstrap_policy_metrics(
    labels: np.ndarray,
    alerts: np.ndarray,
    repeats: int = 300,
    random_state: int = 42,
) -> dict[str, Any]:
    rng = np.random.default_rng(random_state)
    precision: list[float] = []
    recall: list[float] = []
    lift: list[float] = []
    for _ in range(repeats):
        indices = rng.integers(0, len(labels), size=len(labels))
        sampled = _policy_metrics(labels[indices], alerts[indices])
        precision.append(sampled["precision"])
        recall.append(sampled["recall"])
        lift.append(sampled["lift_vs_random"])

    def interval(values: list[float]) -> dict[str, float]:
        return {
            "p05": float(np.quantile(values, 0.05)),
            "median": float(np.median(values)),
            "p95": float(np.quantile(values, 0.95)),
        }

    return {
        "repeats": repeats,
        "precision": interval(precision),
        "recall": interval(recall),
        "lift_vs_random": interval(lift),
    }


def evaluate_alert_policy(frame: pd.DataFrame) -> dict[str, Any]:
    """Tune score thresholds on the first half and test on the later half."""
    dates = np.sort(frame["date"].drop_duplicates().to_numpy())
    if len(dates) < 4:
        raise ValueError("Impact evaluation requires at least four distinct dates")
    cutoff = pd.Timestamp(dates[len(dates) // 2])
    development = frame.loc[frame["date"] < cutoff].copy()
    holdout = frame.loc[frame["date"] >= cutoff].copy()
    if development.empty or holdout.empty:
        raise ValueError("Chronological impact split contains an empty partition")

    holdout_labels = _top_k_mask(holdout["realized_materiality"], 0.10)
    score_columns = ["candidate_outflow", "impact_score"]
    if "behavior_pvalue" in frame:
        frame = frame.copy()
        frame["behavior_score"] = 1.0 - frame["behavior_pvalue"].fillna(1.0)
        frame["hybrid_score"] = 0.85 * frame["impact_score"] + 0.15 * frame[
            "behavior_score"
        ]
        development = frame.loc[frame["date"] < cutoff].copy()
        holdout = frame.loc[frame["date"] >= cutoff].copy()
        score_columns.extend(["behavior_score", "hybrid_score"])

    policies: dict[str, Any] = {}
    for score in score_columns:
        threshold = float(development[score].quantile(0.95, interpolation="higher"))
        alerts = holdout[score].to_numpy() >= threshold
        policies[score] = {
            "threshold_from_development": threshold,
            **_policy_metrics(holdout_labels, alerts),
        }

    correlation = float(
        holdout["impact_score"].corr(holdout["realized_materiality"], method="spearman")
    )
    impact = policies["impact_score"]
    amount = policies["candidate_outflow"]
    checks = {
        "impact_score_positive_rank_correlation": correlation > 0,
        "impact_lift_above_random": impact["lift_vs_random"] > 1.0,
        "impact_recall_not_worse_than_amount_by_over_2pp": impact["recall"]
        >= amount["recall"] - 0.02,
        "impact_recall_beats_amount_by_at_least_3pp": impact["recall"]
        >= amount["recall"] + 0.03,
    }
    impact_threshold = policies["impact_score"]["threshold_from_development"]
    impact_alerts = holdout["impact_score"].to_numpy() >= impact_threshold
    bootstrap = _bootstrap_policy_metrics(holdout_labels, impact_alerts)
    checks["bootstrap_lift_p05_above_random"] = (
        bootstrap["lift_vs_random"]["p05"] > 1.0
    )
    return {
        "evaluation": "chronological half split; threshold on earlier dates, test on later dates",
        "cutoff": cutoff.isoformat(),
        "material_label": "top 10% candidate share of realized 7/14/30-day spending",
        "alert_budget": "target 5%; realized rate may differ after temporal drift",
        "impact_spearman": correlation,
        "policies": policies,
        "selected_policy": "impact_score",
        "behavior_role": "contextual evidence for explanation; not a hard alert gate",
        "hybrid_promoted": False,
        "impact_bootstrap": bootstrap,
        "gate": {"passed": bool(all(checks.values())), "checks": checks},
    }


def _attach_behavior(frame: pd.DataFrame, path: Path | None) -> pd.DataFrame:
    if path is None or not path.exists():
        return frame
    behavior = pd.read_parquet(path)
    behavior["date"] = pd.to_datetime(behavior["date"]).dt.normalize()
    behavior = behavior.loc[behavior["type"].eq("out")]
    daily = (
        behavior.groupby(["customer_id", "date"], as_index=False)
        .agg(behavior_pvalue=("conformal_pvalue", "min"))
    )
    return frame.merge(daily, on=["customer_id", "date"], how="left")


def run_impact_experiment(paths: ImpactPaths) -> dict[str, Any]:
    forecast = pd.read_parquet(paths.forecast_predictions)
    forecast["date"] = pd.to_datetime(forecast["date"]).dt.normalize()
    scored = add_realized_materiality(add_counterfactual_impact(forecast))
    scored = _attach_behavior(scored, paths.behavior_predictions)
    evaluation = evaluate_alert_policy(scored)
    result = {
        "method": "counterfactual spending-load scenario over calibrated outflow quantiles",
        "causal_claim": False,
        "rows": len(scored),
        "behavior_evidence_attached": "behavior_pvalue" in scored,
        "impact_summary": {
            "median_spending_load_share_7d": float(
                scored["spending_load_share_7"].median()
            ),
            "p90_spending_load_share_7d": float(
                scored["spending_load_share_7"].quantile(0.90)
            ),
            "median_equivalent_spending_days": float(
                scored["equivalent_spending_days"].median()
            ),
        },
        "policy_backtest": evaluation,
    }
    paths.output_dir.mkdir(parents=True, exist_ok=True)
    (paths.output_dir / "impact_metrics.json").write_text(
        json.dumps(result, indent=2), encoding="utf-8"
    )
    scored.to_parquet(paths.output_dir / "impact_test_predictions.parquet", index=False)
    selected = evaluation["policies"][evaluation["selected_policy"]]
    (paths.output_dir / "alert_policy.json").write_text(
        json.dumps(
            {
                "version": "impact-policy-v1",
                "score": evaluation["selected_policy"],
                "threshold": selected["threshold_from_development"],
                "threshold_source": "chronological development half",
                "holdout_metrics": {
                    key: selected[key]
                    for key in ("alert_rate", "precision", "recall", "lift_vs_random")
                },
                "behavior_used_as_hard_gate": False,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    return result
