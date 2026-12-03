from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor

from .anomaly import FEATURE_COLUMNS, _fit_quantile, build_anomaly_frame
from .data import load_user_transactions


HISTORY_BINS = [19, 50, 100, np.inf]
HISTORY_LABELS = ["20_50", "51_100", "101_plus"]
OUTFLOW_TYPES = {"out"}


@dataclass(frozen=True)
class ConformalPaths:
    transactions: Path
    eligible_users: Path
    output_dir: Path


def _history_bucket(frame: pd.DataFrame) -> pd.Series:
    return pd.cut(
        frame["history_count"],
        bins=HISTORY_BINS,
        labels=HISTORY_LABELS,
        include_lowest=True,
    ).astype("string")


def _mondrian_keys(frame: pd.DataFrame) -> pd.Series:
    return frame["type"].astype("string") + "|" + _history_bucket(frame)


def normalized_upper_residual(
    actual_log_amount: np.ndarray,
    predicted_q50: np.ndarray,
    predicted_q95: np.ndarray,
    min_width: float = 0.05,
    width_power: float = 1.0,
) -> np.ndarray:
    width = np.maximum(predicted_q95 - predicted_q50, min_width)
    return (actual_log_amount - predicted_q95) / np.power(width, width_power)


def fit_mondrian_calibrator(
    calibration_frame: pd.DataFrame,
    scores: np.ndarray,
    min_group_size: int = 200,
) -> dict[str, Any]:
    keys = _mondrian_keys(calibration_frame).to_numpy(dtype=str)
    types = calibration_frame["type"].astype(str).to_numpy()
    exact: dict[str, np.ndarray] = {}
    by_type: dict[str, np.ndarray] = {}
    for key in np.unique(keys):
        values = np.sort(scores[keys == key])
        if len(values) >= min_group_size:
            exact[key] = values
    for transaction_type in np.unique(types):
        values = np.sort(scores[types == transaction_type])
        if len(values) >= min_group_size:
            by_type[transaction_type] = values
    return {
        "exact": exact,
        "by_type": by_type,
        "global": np.sort(scores),
        "min_group_size": min_group_size,
    }


def conformal_pvalues(
    calibrator: dict[str, Any],
    frame: pd.DataFrame,
    scores: np.ndarray,
) -> np.ndarray:
    keys = _mondrian_keys(frame).to_numpy(dtype=str)
    types = frame["type"].astype(str).to_numpy()
    result = np.empty(len(frame), dtype="float64")
    for index, (key, transaction_type, score) in enumerate(
        zip(keys, types, scores, strict=True)
    ):
        reference = calibrator["exact"].get(key)
        if reference is None:
            reference = calibrator["by_type"].get(transaction_type)
        if reference is None:
            reference = calibrator["global"]
        count_at_least_as_extreme = len(reference) - np.searchsorted(
            reference, score, side="left"
        )
        result[index] = (1 + count_at_least_as_extreme) / (len(reference) + 1)
    return result


def conformal_labels(pvalues: np.ndarray) -> np.ndarray:
    return np.select(
        [pvalues <= 0.01, pvalues <= 0.05],
        ["high_confidence_outlier", "uncertain"],
        default="normal",
    )


def format_behavior_output(predictions: pd.DataFrame) -> pd.DataFrame:
    """Expose a stable, human-facing contract without making the model the alert."""
    frame = predictions.copy()
    pvalues = frame["conformal_pvalue"].to_numpy(dtype="float64")
    frame["behavior_pvalue"] = pvalues
    frame["personal_extremeness_percentile"] = np.clip((1.0 - pvalues) * 100, 0, 100)
    frame["behavior_level"] = np.select(
        [pvalues <= 0.01, pvalues <= 0.05],
        ["strong_difference", "noticeable_difference"],
        default="usual_range",
    )
    frame["coverage_level"] = np.select(
        [frame["history_count"].ge(100), frame["history_count"].ge(50)],
        ["high", "medium"],
        default="limited",
    )
    frame["reason_code"] = np.where(
        frame["amount"] > frame["predicted_q95_amount"],
        "amount_above_personal_expected_range",
        "amount_within_personal_expected_range",
    )
    frame["behavior_status"] = np.where(
        np.isfinite(pvalues), "scored", "insufficient_data"
    )
    return frame


def profile_scorable_mask(frame: pd.DataFrame) -> np.ndarray:
    """Fail open when the core historical profile is unavailable."""
    profile_columns = ["prior_user_mean", "prior_user_std", "prior_user_q95"]
    return ~frame[profile_columns].isna().all(axis=1).to_numpy()


def adaptive_alpha_path(
    pvalues: np.ndarray,
    target_rate: float = 0.05,
    gamma: float = 0.001,
    min_alpha: float = 0.001,
    max_alpha: float = 0.20,
) -> tuple[np.ndarray, np.ndarray]:
    """Online ACI update; each decision only uses earlier alert outcomes."""
    alpha = target_rate
    alpha_before = np.empty(len(pvalues), dtype="float64")
    alerts = np.empty(len(pvalues), dtype=bool)
    for index, pvalue in enumerate(pvalues):
        alpha_before[index] = alpha
        alerts[index] = pvalue <= alpha
        alpha = float(
            np.clip(
                alpha + gamma * (target_rate - float(alerts[index])),
                min_alpha,
                max_alpha,
            )
        )
    return alpha_before, alerts


def _refit_quantile(
    train: pd.DataFrame,
    validation: pd.DataFrame,
    alpha: float,
    random_state: int,
) -> LGBMRegressor:
    tuned = _fit_quantile(train, validation, alpha, random_state)
    params = tuned.get_params()
    params["n_estimators"] = max(1, int(tuned.best_iteration_))
    refit = LGBMRegressor(**params)
    combined = pd.concat([train, validation], ignore_index=True)
    refit.fit(combined[FEATURE_COLUMNS], combined["log_amount"])
    return refit


def _fold_boundaries(test_month: str) -> dict[str, pd.Timestamp]:
    test_start = pd.Timestamp(f"{test_month}-01")
    calibration_start = test_start - pd.offsets.MonthBegin(1)
    validation_start = calibration_start - pd.offsets.MonthBegin(1)
    return {
        "validation_start": validation_start,
        "calibration_start": calibration_start,
        "test_start": test_start,
        "test_end": test_start + pd.offsets.MonthBegin(1),
    }


def _partition_fold(frame: pd.DataFrame, test_month: str) -> dict[str, pd.DataFrame]:
    bounds = _fold_boundaries(test_month)
    return {
        "train": frame.loc[frame["date"] < bounds["validation_start"]].copy(),
        "validation": frame.loc[
            (frame["date"] >= bounds["validation_start"])
            & (frame["date"] < bounds["calibration_start"])
        ].copy(),
        "calibration": frame.loc[
            (frame["date"] >= bounds["calibration_start"])
            & (frame["date"] < bounds["test_start"])
        ].copy(),
        "test": frame.loc[
            (frame["date"] >= bounds["test_start"])
            & (frame["date"] < bounds["test_end"])
        ].copy(),
    }


def _predict_scores(
    frame: pd.DataFrame,
    median_model: LGBMRegressor,
    upper_model: LGBMRegressor,
    amount_multiplier: float = 1.0,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    feature_columns = list(median_model.feature_name_)
    if feature_columns != list(upper_model.feature_name_):
        raise ValueError("q50 and q95 models use different feature schemas")
    q50 = median_model.predict(frame[feature_columns])
    q95 = np.maximum(upper_model.predict(frame[feature_columns]), q50)
    actual = np.log1p(np.expm1(frame["log_amount"].to_numpy()) * amount_multiplier)
    width_power = float(getattr(upper_model, "finpath_width_power", 1.0))
    scores = normalized_upper_residual(actual, q50, q95, width_power=width_power)
    return scores, q50, q95


def _fold_metrics(
    test: pd.DataFrame,
    calibrator: dict[str, Any],
    median_model: LGBMRegressor,
    upper_model: LGBMRegressor,
) -> tuple[dict[str, Any], pd.DataFrame]:
    test = test.sort_values(["date", "customer_id"], kind="stable").reset_index(drop=True)
    scores, q50, q95 = _predict_scores(test, median_model, upper_model)
    pvalues = conformal_pvalues(calibrator, test, scores)
    outflow = test["type"].isin(OUTFLOW_TYPES).to_numpy()
    scorable = profile_scorable_mask(test)
    scorable_outflow = outflow & scorable
    outflow_alpha, outflow_alerts = adaptive_alpha_path(pvalues[scorable_outflow])
    alpha_path = np.full(len(test), np.nan, dtype="float64")
    alpha_path[scorable_outflow] = outflow_alpha
    adaptive_alerts = np.zeros(len(test), dtype=bool)
    adaptive_alerts[scorable_outflow] = outflow_alerts
    customer_ids = test.loc[outflow, "customer_id"].to_numpy()

    adaptive_labels = np.full(len(test), "normal", dtype=object)
    adaptive_labels[~scorable] = "insufficient_data"
    adaptive_labels[adaptive_alerts] = "uncertain"
    adaptive_labels[adaptive_alerts & (pvalues <= 0.01)] = "high_confidence_outlier"

    result: dict[str, Any] = {
        "rows": len(test),
        "outflow_rows": int(outflow.sum()),
        "scorable_outflow_rate": float(scorable_outflow.sum() / outflow.sum()),
        "skipped_missing_profile_rows": int((outflow & ~scorable).sum()),
        "alert_rate_5pct": float(adaptive_alerts[outflow].mean()),
        "static_alert_rate_5pct": float((pvalues[outflow] <= 0.05).mean()),
        "alert_rate_1pct": float((pvalues[outflow] <= 0.01).mean()),
        "adaptive_alpha": {
            "target": 0.05,
            "gamma": 0.001,
            "mean": float(outflow_alpha.mean()),
            "end": float(outflow_alpha[-1]),
            "min": float(outflow_alpha.min()),
            "max": float(outflow_alpha.max()),
        },
        "label_counts": pd.Series(adaptive_labels[outflow]).value_counts().to_dict(),
        "recall_5pct": {},
        "static_recall_5pct": {},
        "recall_1pct": {},
        "macro_user_recall_5pct": {},
        "alert_rate_5pct_by_type": {},
    }
    for transaction_type in sorted(OUTFLOW_TYPES):
        mask = test["type"].eq(transaction_type).to_numpy()
        result["alert_rate_5pct_by_type"][transaction_type] = float(
            adaptive_alerts[mask].mean()
        )

    for multiplier in (2, 3, 5):
        injected_scores, _, _ = _predict_scores(
            test, median_model, upper_model, amount_multiplier=multiplier
        )
        injected_pvalues = conformal_pvalues(calibrator, test, injected_scores)
        hits_5 = injected_pvalues[outflow] <= alpha_path[outflow]
        static_hits_5 = injected_pvalues[outflow] <= 0.05
        hits_1 = injected_pvalues[outflow] <= 0.01
        result["recall_5pct"][f"{multiplier}x"] = float(hits_5.mean())
        result["static_recall_5pct"][f"{multiplier}x"] = float(static_hits_5.mean())
        result["recall_1pct"][f"{multiplier}x"] = float(hits_1.mean())
        result["macro_user_recall_5pct"][f"{multiplier}x"] = float(
            pd.Series(hits_5).groupby(customer_ids).mean().mean()
        )

    predictions = test[["customer_id", "date", "type", "amount", "history_count"]].copy()
    predictions["predicted_q50_amount"] = np.expm1(q50).clip(min=0)
    predictions["predicted_q95_amount"] = np.expm1(q95).clip(min=0)
    predictions["nonconformity_score"] = scores
    predictions["conformal_pvalue"] = pvalues
    predictions["adaptive_alpha"] = alpha_path
    predictions["adaptive_alert"] = adaptive_alerts
    predictions["conformal_label"] = adaptive_labels
    return result, format_behavior_output(predictions)


def _stability_summary(folds: list[dict[str, Any]]) -> dict[str, Any]:
    alert = np.asarray([fold["alert_rate_5pct"] for fold in folds])
    summary: dict[str, Any] = {
        "folds": len(folds),
        "alert_rate_5pct_mean": float(alert.mean()),
        "alert_rate_5pct_std": float(alert.std(ddof=0)),
        "alert_rate_5pct_range": float(alert.max() - alert.min()),
        "alert_rate_5pct_max_absolute_error": float(np.max(np.abs(alert - 0.05))),
        "recall_5pct_mean": {},
        "recall_5pct_std": {},
        "recall_5pct_min": {},
    }
    for multiplier in (2, 3, 5):
        key = f"{multiplier}x"
        values = np.asarray([fold["recall_5pct"][key] for fold in folds])
        summary["recall_5pct_mean"][key] = float(values.mean())
        summary["recall_5pct_std"][key] = float(values.std(ddof=0))
        summary["recall_5pct_min"][key] = float(values.min())
    return summary


def _potential_gate(stability: dict[str, Any]) -> dict[str, Any]:
    checks = {
        "mean_alert_rate_between_3_and_7pct": 0.03
        <= stability["alert_rate_5pct_mean"]
        <= 0.07,
        "alert_rate_range_at_most_3pp": stability["alert_rate_5pct_range"] <= 0.03,
        "mean_recall_3x_at_least_50pct": stability["recall_5pct_mean"]["3x"] >= 0.50,
        "mean_recall_5x_at_least_75pct": stability["recall_5pct_mean"]["5x"] >= 0.75,
        "minimum_fold_recall_5x_at_least_70pct": stability["recall_5pct_min"]["5x"] >= 0.70,
    }
    return {"passed": bool(all(checks.values())), "checks": checks}


def _robustness_metrics(
    calibration: pd.DataFrame,
    calibration_scores: np.ndarray,
    test: pd.DataFrame,
    median_model: LGBMRegressor,
    upper_model: LGBMRegressor,
    nominal_calibrator: dict[str, Any],
    nominal_metrics: dict[str, Any],
    random_state: int,
) -> dict[str, Any]:
    rng = np.random.default_rng(random_state)
    nominal_alert = nominal_metrics["alert_rate_5pct"]
    nominal_recall_3x = nominal_metrics["recall_5pct"]["3x"]
    result: dict[str, Any] = {
        "nominal_alert_rate_5pct": nominal_alert,
        "nominal_recall_3x": nominal_recall_3x,
        "calibration_subsample": {},
        "calibration_contamination": {},
        "amount_drift": {},
        "missing_history_features": {},
    }

    for fraction in (0.50, 0.25):
        alert_rates: list[float] = []
        recalls: list[float] = []
        for _ in range(5):
            indices = rng.choice(len(calibration), size=int(len(calibration) * fraction), replace=False)
            sampled_calibrator = fit_mondrian_calibrator(
                calibration.iloc[indices].reset_index(drop=True), calibration_scores[indices]
            )
            metrics, _ = _fold_metrics(test, sampled_calibrator, median_model, upper_model)
            alert_rates.append(metrics["alert_rate_5pct"])
            recalls.append(metrics["recall_5pct"]["3x"])
        result["calibration_subsample"][f"{int(fraction * 100)}pct"] = {
            "alert_rate_mean": float(np.mean(alert_rates)),
            "alert_rate_std": float(np.std(alert_rates)),
            "recall_3x_mean": float(np.mean(recalls)),
            "recall_3x_std": float(np.std(recalls)),
        }

    order = np.argsort(calibration_scores)[::-1]
    for fraction in (0.01, 0.03):
        count = max(1, int(len(calibration) * fraction))
        contam_indices = np.resize(order[: max(1, count)], count)
        contaminated_frame = pd.concat(
            [calibration, calibration.iloc[contam_indices]], ignore_index=True
        )
        contaminated_scores = np.concatenate(
            [calibration_scores, calibration_scores[contam_indices]]
        )
        contaminated_calibrator = fit_mondrian_calibrator(
            contaminated_frame, contaminated_scores
        )
        metrics, _ = _fold_metrics(test, contaminated_calibrator, median_model, upper_model)
        result["calibration_contamination"][f"{int(fraction * 100)}pct"] = {
            "alert_rate_5pct": metrics["alert_rate_5pct"],
            "recall_3x": metrics["recall_5pct"]["3x"],
        }

    base_scores, _, _ = _predict_scores(test, median_model, upper_model)
    outflow = test["type"].isin(OUTFLOW_TYPES).to_numpy()
    for multiplier in (1.10, 1.25):
        drift_scores, _, _ = _predict_scores(
            test, median_model, upper_model, amount_multiplier=multiplier
        )
        drift_pvalues = conformal_pvalues(nominal_calibrator, test, drift_scores)
        _, drift_outflow_alerts = adaptive_alpha_path(drift_pvalues[outflow])
        result["amount_drift"][f"plus_{int((multiplier - 1) * 100)}pct"] = {
            "adaptive_alert_rate_5pct": float(drift_outflow_alerts.mean()),
            "static_alert_rate_5pct": float((drift_pvalues[outflow] <= 0.05).mean()),
            "score_shift_mean": float((drift_scores[outflow] - base_scores[outflow]).mean()),
        }

    missing_columns = [
        "prior_user_mean",
        "prior_user_std",
        "prior_user_q95",
        "prior_type_mean",
        "prior_type_std",
    ]
    for fraction in (0.10, 0.25):
        damaged = test.copy()
        indices = rng.choice(len(damaged), size=int(len(damaged) * fraction), replace=False)
        damaged.loc[damaged.index[indices], missing_columns] = np.nan
        metrics, _ = _fold_metrics(damaged, nominal_calibrator, median_model, upper_model)
        result["missing_history_features"][f"{int(fraction * 100)}pct"] = {
            "alert_rate_5pct": metrics["alert_rate_5pct"],
            "recall_3x": metrics["recall_5pct"]["3x"],
            "scorable_outflow_rate": metrics["scorable_outflow_rate"],
            "skipped_rows": metrics["skipped_missing_profile_rows"],
        }

    checks = {
        "half_calibration_alert_shift_at_most_1_5pp": abs(
            result["calibration_subsample"]["50pct"]["alert_rate_mean"] - nominal_alert
        )
        <= 0.015,
        "one_percent_contamination_recall_drop_at_most_5pp": nominal_recall_3x
        - result["calibration_contamination"]["1pct"]["recall_3x"]
        <= 0.05,
        "ten_percent_missing_alert_shift_at_most_1_5pp": abs(
            result["missing_history_features"]["10pct"]["alert_rate_5pct"]
            - nominal_alert
        )
        <= 0.015,
        "ten_percent_missing_recall_near_fail_open_bound": result[
            "missing_history_features"
        ]["10pct"]["recall_3x"]
        >= nominal_recall_3x * 0.90 - 0.01,
    }
    result["gate"] = {"passed": bool(all(checks.values())), "checks": checks}
    return result


def run_conformal_backtest(
    paths: ConformalPaths,
    test_months: tuple[str, ...] = ("2023-08", "2023-09", "2023-10", "2023-11", "2023-12"),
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

    fold_metrics: list[dict[str, Any]] = []
    predictions: list[pd.DataFrame] = []
    final_bundle: dict[str, Any] | None = None
    final_parts: dict[str, pd.DataFrame] | None = None
    final_calibration_scores: np.ndarray | None = None

    for fold_index, test_month in enumerate(test_months):
        parts = _partition_fold(frame, test_month)
        if any(part.empty for part in parts.values()):
            raise ValueError(f"Empty partition in fold {test_month}")
        median_model = _refit_quantile(
            parts["train"], parts["validation"], 0.50, random_state + fold_index
        )
        upper_model = _refit_quantile(
            parts["train"], parts["validation"], 0.95, random_state + fold_index
        )
        calibration_scores, _, _ = _predict_scores(
            parts["calibration"], median_model, upper_model
        )
        calibrator = fit_mondrian_calibrator(parts["calibration"], calibration_scores)
        metrics, fold_predictions = _fold_metrics(
            parts["test"], calibrator, median_model, upper_model
        )
        metrics["test_month"] = test_month
        metrics["rows_train"] = len(parts["train"])
        metrics["rows_validation"] = len(parts["validation"])
        metrics["rows_calibration"] = len(parts["calibration"])
        fold_predictions["test_month"] = test_month
        fold_metrics.append(metrics)
        predictions.append(fold_predictions)
        if test_month == test_months[-1]:
            final_bundle = {
                "median_model": median_model,
                "upper_model": upper_model,
                "calibrator": calibrator,
                "feature_columns": FEATURE_COLUMNS,
                "min_history": min_history,
                "label_policy": {
                    "normal": "p > 0.05",
                    "uncertain": "0.01 < p <= 0.05",
                    "high_confidence_outlier": "p <= 0.01",
                },
            }
            final_parts = parts
            final_calibration_scores = calibration_scores

    stability = _stability_summary(fold_metrics)
    potential_gate = _potential_gate(stability)
    result: dict[str, Any] = {
        "dataset": "luisdavidtrejosrojas/cofinfad",
        "contract": "direction_only",
        "unknown_direction_excluded": True,
        "users": len(customer_ids),
        "method": "one-sided Mondrian conformal on normalized quantile residuals",
        "folds": fold_metrics,
        "stability": stability,
        "potential_gate": potential_gate,
    }

    if potential_gate["passed"]:
        assert final_bundle is not None
        assert final_parts is not None
        assert final_calibration_scores is not None
        result["robustness"] = _robustness_metrics(
            final_parts["calibration"],
            final_calibration_scores,
            final_parts["test"],
            final_bundle["median_model"],
            final_bundle["upper_model"],
            final_bundle["calibrator"],
            fold_metrics[-1],
            random_state,
        )
    else:
        result["robustness"] = {"skipped": True, "reason": "potential gate failed"}

    paths.output_dir.mkdir(parents=True, exist_ok=True)
    (paths.output_dir / "backtest_metrics.json").write_text(
        json.dumps(result, indent=2), encoding="utf-8"
    )
    pd.DataFrame(fold_metrics).to_json(
        paths.output_dir / "fold_metrics.jsonl", orient="records", lines=True
    )
    pd.concat(predictions, ignore_index=True).to_parquet(
        paths.output_dir / "backtest_predictions.parquet", index=False
    )
    if final_bundle is not None:
        joblib.dump(final_bundle, paths.output_dir / "final_conformal_bundle.joblib")
    return result
