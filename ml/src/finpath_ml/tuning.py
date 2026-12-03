from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor, early_stopping, log_evaluation

from .anomaly import BASE_FEATURE_COLUMNS, ENHANCED_FEATURE_COLUMNS, build_anomaly_frame
from .conformal import (
    _fold_metrics,
    _partition_fold,
    _predict_scores,
    _robustness_metrics,
    _stability_summary,
    fit_mondrian_calibrator,
)
from .data import load_user_transactions


@dataclass(frozen=True)
class TuningPaths:
    transactions: Path
    eligible_users: Path
    output_dir: Path


MODEL_CONFIGS: dict[str, dict[str, Any]] = {
    "baseline": {
        "features": BASE_FEATURE_COLUMNS,
        "num_leaves": 31,
        "max_depth": -1,
        "min_child_samples": 60,
        "subsample": 0.85,
        "subsample_freq": 0,
        "colsample_bytree": 0.90,
        "reg_alpha": 0.0,
        "reg_lambda": 1.0,
    },
    "enhanced_regularized": {
        "features": ENHANCED_FEATURE_COLUMNS,
        "num_leaves": 31,
        "max_depth": 8,
        "min_child_samples": 150,
        "subsample": 0.85,
        "subsample_freq": 1,
        "colsample_bytree": 0.85,
        "reg_alpha": 0.10,
        "reg_lambda": 3.0,
    },
    "enhanced_compact": {
        "features": ENHANCED_FEATURE_COLUMNS,
        "num_leaves": 15,
        "max_depth": 6,
        "min_child_samples": 200,
        "subsample": 0.90,
        "subsample_freq": 1,
        "colsample_bytree": 0.90,
        "reg_alpha": 0.10,
        "reg_lambda": 3.0,
    },
}


CANDIDATES: tuple[dict[str, Any], ...] = (
    {"name": "baseline", "model_config": "baseline", "width_power": 1.0},
    {
        "name": "enhanced_regularized_beta1",
        "model_config": "enhanced_regularized",
        "width_power": 1.0,
    },
    {
        "name": "enhanced_regularized_beta05",
        "model_config": "enhanced_regularized",
        "width_power": 0.5,
    },
    {
        "name": "enhanced_compact_beta05",
        "model_config": "enhanced_compact",
        "width_power": 0.5,
    },
)


def _fit_candidate_quantile(
    train: pd.DataFrame,
    validation: pd.DataFrame,
    alpha: float,
    config: dict[str, Any],
    random_state: int,
) -> LGBMRegressor:
    features = config["features"]
    model = LGBMRegressor(
        objective="quantile",
        alpha=alpha,
        n_estimators=700,
        learning_rate=0.04,
        num_leaves=config["num_leaves"],
        max_depth=config["max_depth"],
        min_child_samples=config["min_child_samples"],
        subsample=config["subsample"],
        subsample_freq=config["subsample_freq"],
        colsample_bytree=config["colsample_bytree"],
        reg_alpha=config["reg_alpha"],
        reg_lambda=config["reg_lambda"],
        random_state=random_state,
        n_jobs=-1,
        verbosity=-1,
    )
    model.fit(
        train[features],
        train["log_amount"],
        eval_X=validation[features],
        eval_y=validation["log_amount"],
        callbacks=[early_stopping(60, verbose=False), log_evaluation(0)],
    )
    params = model.get_params()
    params["n_estimators"] = max(1, int(model.best_iteration_))
    refit = LGBMRegressor(**params)
    combined = pd.concat([train, validation], ignore_index=True)
    refit.fit(combined[features], combined["log_amount"])
    return refit


def _fit_model_pair(
    parts: dict[str, pd.DataFrame],
    model_config_name: str,
    random_state: int,
) -> tuple[LGBMRegressor, LGBMRegressor]:
    config = MODEL_CONFIGS[model_config_name]
    median = _fit_candidate_quantile(
        parts["train"], parts["validation"], 0.50, config, random_state
    )
    upper = _fit_candidate_quantile(
        parts["train"], parts["validation"], 0.95, config, random_state
    )
    return median, upper


def _evaluate_candidate_on_fold(
    parts: dict[str, pd.DataFrame],
    models: tuple[LGBMRegressor, LGBMRegressor],
    width_power: float,
) -> tuple[dict[str, Any], dict[str, Any]]:
    median, upper = models
    median.finpath_width_power = width_power
    upper.finpath_width_power = width_power
    calibration_scores, _, _ = _predict_scores(parts["calibration"], median, upper)
    calibrator = fit_mondrian_calibrator(parts["calibration"], calibration_scores)
    metrics, _ = _fold_metrics(parts["test"], calibrator, median, upper)
    context = {
        "median_model": median,
        "upper_model": upper,
        "calibrator": calibrator,
        "calibration_scores": calibration_scores,
        "parts": parts,
    }
    return metrics, context


def _candidate_summary(folds: list[dict[str, Any]]) -> dict[str, Any]:
    stability = _stability_summary(folds)
    recall_2x = stability["recall_5pct_mean"]["2x"]
    recall_3x = stability["recall_5pct_mean"]["3x"]
    score = (
        0.65 * recall_2x
        + 0.35 * recall_3x
        - 0.20 * stability["recall_5pct_std"]["2x"]
        - max(0.0, stability["alert_rate_5pct_range"] - 0.01)
    )
    return {"selection_score": float(score), "stability": stability}


def _run_candidate_set(
    frame: pd.DataFrame,
    months: tuple[str, ...],
    candidates: tuple[dict[str, Any], ...],
    random_state: int,
) -> tuple[dict[str, Any], dict[str, dict[str, Any]]]:
    results = {candidate["name"]: {"folds": []} for candidate in candidates}
    last_context: dict[str, dict[str, Any]] = {}
    for fold_index, month in enumerate(months):
        parts = _partition_fold(frame, month)
        needed_configs = sorted({candidate["model_config"] for candidate in candidates})
        model_cache = {
            config_name: _fit_model_pair(
                parts, config_name, random_state + fold_index * 10
            )
            for config_name in needed_configs
        }
        for candidate in candidates:
            metrics, context = _evaluate_candidate_on_fold(
                parts,
                model_cache[candidate["model_config"]],
                candidate["width_power"],
            )
            metrics["test_month"] = month
            results[candidate["name"]]["folds"].append(metrics)
            last_context[candidate["name"]] = context
    for candidate in candidates:
        results[candidate["name"]].update(
            _candidate_summary(results[candidate["name"]]["folds"])
        )
        results[candidate["name"]]["model_config"] = candidate["model_config"]
        results[candidate["name"]]["width_power"] = candidate["width_power"]
    return results, last_context


def _promotion_gate(selected: dict[str, Any], baseline: dict[str, Any]) -> dict[str, Any]:
    selected_stability = selected["stability"]
    baseline_stability = baseline["stability"]
    selected_weighted = (
        0.65 * selected_stability["recall_5pct_mean"]["2x"]
        + 0.35 * selected_stability["recall_5pct_mean"]["3x"]
    )
    baseline_weighted = (
        0.65 * baseline_stability["recall_5pct_mean"]["2x"]
        + 0.35 * baseline_stability["recall_5pct_mean"]["3x"]
    )
    checks = {
        "weighted_recall_improves_by_at_least_1pp": selected_weighted
        >= baseline_weighted + 0.01,
        "recall_2x_not_worse": selected_stability["recall_5pct_mean"]["2x"]
        >= baseline_stability["recall_5pct_mean"]["2x"],
        "recall_3x_not_worse": selected_stability["recall_5pct_mean"]["3x"]
        >= baseline_stability["recall_5pct_mean"]["3x"],
        "alert_rate_range_at_most_2pp": selected_stability["alert_rate_5pct_range"]
        <= 0.02,
    }
    return {
        "passed": bool(all(checks.values())),
        "checks": checks,
        "selected_weighted_recall": float(selected_weighted),
        "baseline_weighted_recall": float(baseline_weighted),
        "improvement": float(selected_weighted - baseline_weighted),
    }


def run_tuning_experiment(
    paths: TuningPaths,
    development_months: tuple[str, ...] = ("2023-08", "2023-09", "2023-10"),
    holdout_months: tuple[str, ...] = ("2023-11", "2023-12"),
    min_history: int = 20,
    max_users: int | None = None,
    random_state: int = 42,
) -> dict[str, Any]:
    eligible = pd.read_csv(paths.eligible_users)
    if max_users is not None:
        eligible = eligible.head(max_users)
    customer_ids = set(eligible["customer_id"].astype(int))
    transactions = load_user_transactions(paths.transactions, customer_ids)
    frame = build_anomaly_frame(transactions, min_history=min_history)

    development_results, _ = _run_candidate_set(
        frame, development_months, CANDIDATES, random_state
    )
    selected_name = max(
        development_results,
        key=lambda name: development_results[name]["selection_score"],
    )
    selected_candidate = next(
        candidate for candidate in CANDIDATES if candidate["name"] == selected_name
    )
    baseline_candidate = next(
        candidate for candidate in CANDIDATES if candidate["name"] == "baseline"
    )
    holdout_candidates = (
        baseline_candidate,
        selected_candidate,
    ) if selected_name != "baseline" else (baseline_candidate,)
    holdout_results, holdout_context = _run_candidate_set(
        frame, holdout_months, holdout_candidates, random_state + 100
    )
    promotion = _promotion_gate(
        holdout_results[selected_name], holdout_results["baseline"]
    ) if selected_name != "baseline" else {
        "passed": False,
        "checks": {"non_baseline_candidate_selected": False},
        "improvement": 0.0,
    }

    result: dict[str, Any] = {
        "dataset": "luisdavidtrejosrojas/cofinfad",
        "users": len(customer_ids),
        "development_months": list(development_months),
        "holdout_months": list(holdout_months),
        "candidates": list(CANDIDATES),
        "development_results": development_results,
        "selected_on_development": selected_name,
        "holdout_results": holdout_results,
        "promotion_gate": promotion,
    }

    if promotion["passed"]:
        context = holdout_context[selected_name]
        robustness = _robustness_metrics(
            context["parts"]["calibration"],
            context["calibration_scores"],
            context["parts"]["test"],
            context["median_model"],
            context["upper_model"],
            context["calibrator"],
            holdout_results[selected_name]["folds"][-1],
            random_state,
        )
        result["selected_robustness"] = robustness
        bundle = {
            "median_model": context["median_model"],
            "upper_model": context["upper_model"],
            "calibrator": context["calibrator"],
            "feature_columns": list(context["median_model"].feature_name_),
            "width_power": selected_candidate["width_power"],
            "candidate": selected_name,
            "min_history": min_history,
        }
    else:
        result["selected_robustness"] = {
            "skipped": True,
            "reason": "promotion gate failed",
        }
        bundle = None

    paths.output_dir.mkdir(parents=True, exist_ok=True)
    (paths.output_dir / "tuning_metrics.json").write_text(
        json.dumps(result, indent=2), encoding="utf-8"
    )
    if bundle is not None:
        joblib.dump(bundle, paths.output_dir / "promoted_tuned_bundle.joblib")
    return result
