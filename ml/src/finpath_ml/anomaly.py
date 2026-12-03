from __future__ import annotations

import json
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor, early_stopping, log_evaluation
from sklearn.metrics import (
    average_precision_score,
    f1_score,
    mean_absolute_error,
    mean_pinball_loss,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
)

from .data import load_user_transactions
from .features import add_event_features


# The production request only guarantees direction.  The legacy COFINFAD
# transaction type must therefore not be part of the model contract.
TYPE_COLUMNS = ["type_in", "type_out"]
NUMERIC_FEATURES = [
    "history_count",
    "type_history_count",
    "log_days_since_previous",
    "dow_sin",
    "dow_cos",
    "dom_sin",
    "dom_cos",
    "prior_user_mean",
    "prior_user_std",
    "prior_user_q95",
    "prior_type_mean",
    "prior_type_std",
]
BASE_FEATURE_COLUMNS = NUMERIC_FEATURES + TYPE_COLUMNS
RECENT_FEATURES = [
    "log_history_count",
    "type_frequency_prior",
    "prior_user_median",
    "prior_type_q90",
    "recent_user_mean_5",
    "recent_user_std_5",
    "recent_user_max_5",
    "recent_user_mean_10",
    "recent_user_std_10",
    "recent_user_max_10",
    "recent_type_mean_5",
    "recent_type_std_5",
    "recent_gap_mean_5",
]
ENHANCED_FEATURE_COLUMNS = BASE_FEATURE_COLUMNS + RECENT_FEATURES
FEATURE_COLUMNS = BASE_FEATURE_COLUMNS


@dataclass(frozen=True)
class ExperimentPaths:
    transactions: Path
    eligible_users: Path
    output_dir: Path


def _prior_expanding(series: pd.Series, statistic: str) -> pd.Series:
    prior = series.shift(1).expanding(min_periods=2)
    if statistic == "mean":
        return prior.mean()
    if statistic == "std":
        return prior.std()
    if statistic == "q95":
        return prior.quantile(0.95)
    raise ValueError(f"Unsupported statistic: {statistic}")


def _prior_rolling(series: pd.Series, window: int, statistic: str) -> pd.Series:
    prior = series.shift(1).rolling(window=window, min_periods=2)
    if statistic == "mean":
        return prior.mean()
    if statistic == "std":
        return prior.std()
    if statistic == "max":
        return prior.max()
    raise ValueError(f"Unsupported rolling statistic: {statistic}")


def build_anomaly_frame(transactions: pd.DataFrame, min_history: int = 20) -> pd.DataFrame:
    """Build features using only information available before the current event."""
    frame = add_event_features(transactions)
    frame = frame.loc[frame["direction"].isin(["in", "out"])].copy()
    # Reuse the contextual-statistic implementation with direction as its only
    # category.  This makes train-time data match the runtime API contract.
    frame["type"] = frame["direction"].astype("string")
    frame["history_count"] = frame.groupby("customer_id", sort=False).cumcount()
    frame["type_history_count"] = frame.groupby(
        ["customer_id", "type"], sort=False
    ).cumcount()

    by_user = frame.groupby("customer_id", sort=False)["log_amount"]
    frame["prior_user_mean"] = by_user.transform(lambda values: _prior_expanding(values, "mean"))
    frame["prior_user_std"] = by_user.transform(lambda values: _prior_expanding(values, "std"))
    frame["prior_user_q95"] = by_user.transform(lambda values: _prior_expanding(values, "q95"))
    frame["prior_user_median"] = by_user.transform(
        lambda values: values.shift(1).expanding(min_periods=2).median()
    )

    by_user_type = frame.groupby(["customer_id", "type"], sort=False)["log_amount"]
    frame["prior_type_mean"] = by_user_type.transform(
        lambda values: _prior_expanding(values, "mean")
    )
    frame["prior_type_std"] = by_user_type.transform(
        lambda values: _prior_expanding(values, "std")
    )
    frame["prior_type_q90"] = by_user_type.transform(
        lambda values: values.shift(1).expanding(min_periods=2).quantile(0.90)
    )

    frame["log_history_count"] = np.log1p(frame["history_count"])
    frame["type_frequency_prior"] = frame["type_history_count"] / frame[
        "history_count"
    ].clip(lower=1)
    for window in (5, 10):
        frame[f"recent_user_mean_{window}"] = by_user.transform(
            lambda values, size=window: _prior_rolling(values, size, "mean")
        )
        frame[f"recent_user_std_{window}"] = by_user.transform(
            lambda values, size=window: _prior_rolling(values, size, "std")
        )
        frame[f"recent_user_max_{window}"] = by_user.transform(
            lambda values, size=window: _prior_rolling(values, size, "max")
        )
    frame["recent_type_mean_5"] = by_user_type.transform(
        lambda values: _prior_rolling(values, 5, "mean")
    )
    frame["recent_type_std_5"] = by_user_type.transform(
        lambda values: _prior_rolling(values, 5, "std")
    )

    frame["log_days_since_previous"] = np.log1p(
        frame["days_since_previous"].clip(lower=0)
    )
    frame["recent_gap_mean_5"] = frame.groupby("customer_id", sort=False)[
        "days_since_previous"
    ].transform(lambda values: _prior_rolling(values, 5, "mean"))
    frame["dow_sin"] = np.sin(2 * np.pi * frame["day_of_week"] / 7)
    frame["dow_cos"] = np.cos(2 * np.pi * frame["day_of_week"] / 7)
    frame["dom_sin"] = np.sin(2 * np.pi * (frame["day_of_month"] - 1) / 31)
    frame["dom_cos"] = np.cos(2 * np.pi * (frame["day_of_month"] - 1) / 31)

    type_features = pd.get_dummies(frame["type"], prefix="type", dtype="int8")
    type_features = type_features.reindex(columns=TYPE_COLUMNS, fill_value=0)
    frame = pd.concat([frame, type_features], axis=1)
    return frame.loc[frame["history_count"] >= min_history].reset_index(drop=True)


def temporal_split(frame: pd.DataFrame) -> dict[str, pd.DataFrame]:
    """Fixed 2023 split: Jan-Aug train, Sep-Oct validation, Nov-Dec test."""
    return {
        "train": frame.loc[frame["date"] < "2023-09-01"].copy(),
        "validation": frame.loc[
            (frame["date"] >= "2023-09-01") & (frame["date"] < "2023-11-01")
        ].copy(),
        "test": frame.loc[frame["date"] >= "2023-11-01"].copy(),
    }


def _fit_quantile(
    train: pd.DataFrame,
    validation: pd.DataFrame,
    alpha: float,
    random_state: int,
) -> LGBMRegressor:
    model = LGBMRegressor(
        objective="quantile",
        alpha=alpha,
        n_estimators=700,
        learning_rate=0.04,
        num_leaves=31,
        min_child_samples=60,
        subsample=0.85,
        colsample_bytree=0.9,
        reg_lambda=1.0,
        random_state=random_state,
        n_jobs=-1,
        verbosity=-1,
    )
    model.fit(
        train[FEATURE_COLUMNS],
        train["log_amount"],
        eval_X=validation[FEATURE_COLUMNS],
        eval_y=validation["log_amount"],
        callbacks=[early_stopping(60, verbose=False), log_evaluation(0)],
    )
    return model


def _synthetic_detection_metrics(
    test: pd.DataFrame,
    predicted_q95: np.ndarray,
) -> dict[str, Any]:
    outflow = test["type"].eq("out").to_numpy()
    eligible = outflow & test["prior_user_q95"].notna().to_numpy()
    actual = test["log_amount"].to_numpy()
    baseline_q95 = test["prior_user_q95"].to_numpy()

    customer_ids = test["customer_id"].to_numpy()[eligible]
    original_model_score = actual[eligible] - predicted_q95[eligible]
    original_baseline_score = actual[eligible] - baseline_q95[eligible]

    def alert_distribution(scores: np.ndarray) -> dict[str, float]:
        rates = pd.Series(scores > 0).groupby(customer_ids).mean()
        return {
            "p50": float(rates.quantile(0.50)),
            "p90": float(rates.quantile(0.90)),
            "p95": float(rates.quantile(0.95)),
            "share_users_with_any_alert": float(rates.gt(0).mean()),
        }

    detail = pd.DataFrame(
        {
            "month": test.loc[eligible, "date"].dt.to_period("M").astype(str).to_numpy(),
            "type": test.loc[eligible, "type"].astype(str).to_numpy(),
            "model_alert": original_model_score > 0,
            "baseline_alert": original_baseline_score > 0,
        }
    )

    result: dict[str, Any] = {
        "n_outflow_test": int(eligible.sum()),
        "original_alert_rate_model": float((original_model_score > 0).mean()),
        "original_alert_rate_baseline": float((original_baseline_score > 0).mean()),
        "alert_rate_by_month": {
            month: {
                "model": float(group["model_alert"].mean()),
                "baseline": float(group["baseline_alert"].mean()),
            }
            for month, group in detail.groupby("month", sort=True)
        },
        "alert_rate_by_type": {
            transaction_type: {
                "model": float(group["model_alert"].mean()),
                "baseline": float(group["baseline_alert"].mean()),
            }
            for transaction_type, group in detail.groupby("type", sort=True)
        },
        "user_alert_rate_distribution": {
            "model": alert_distribution(original_model_score),
            "baseline": alert_distribution(original_baseline_score),
        },
        "synthetic_protocol": {
            "negative": "original outflow transactions",
            "positive": "same transactions with amount multiplied",
            "class_balance": "1:1 for each multiplier",
            "real_anomaly_labels": False,
        },
        "synthetic_recall": {},
        "synthetic_macro_user_recall": {},
        "synthetic_ranking": {},
    }

    def ranking_metrics(
        original_score: np.ndarray,
        injected_score: np.ndarray,
    ) -> dict[str, Any]:
        labels = np.concatenate(
            [np.zeros(len(original_score), dtype="int8"), np.ones(len(injected_score), dtype="int8")]
        )
        scores = np.concatenate([original_score, injected_score])
        predicted = scores > 0
        fixed_fpr: dict[str, float] = {}
        for fpr in (0.01, 0.05, 0.10):
            threshold = float(np.quantile(original_score, 1 - fpr, method="higher"))
            fixed_fpr[f"{int(fpr * 100)}pct"] = float((injected_score > threshold).mean())
        return {
            "roc_auc": float(roc_auc_score(labels, scores)),
            "average_precision": float(average_precision_score(labels, scores)),
            "precision_at_zero": float(precision_score(labels, predicted, zero_division=0)),
            "recall_at_zero": float(recall_score(labels, predicted, zero_division=0)),
            "f1_at_zero": float(f1_score(labels, predicted, zero_division=0)),
            "recall_at_fixed_fpr": fixed_fpr,
        }

    for multiplier in (2, 3, 5):
        injected = np.log1p(np.expm1(actual) * multiplier)
        injected_model_score = injected[eligible] - predicted_q95[eligible]
        injected_baseline_score = injected[eligible] - baseline_q95[eligible]
        model_hits = injected_model_score > 0
        baseline_hits = injected_baseline_score > 0
        result["synthetic_recall"][f"{multiplier}x"] = {
            "model": float(model_hits.mean()),
            "baseline": float(baseline_hits.mean()),
        }
        result["synthetic_macro_user_recall"][f"{multiplier}x"] = {
            "model": float(pd.Series(model_hits).groupby(customer_ids).mean().mean()),
            "baseline": float(pd.Series(baseline_hits).groupby(customer_ids).mean().mean()),
        }
        result["synthetic_ranking"][f"{multiplier}x"] = {
            "model": ranking_metrics(original_model_score, injected_model_score),
            "baseline": ranking_metrics(original_baseline_score, injected_baseline_score),
        }
    return result


def _prediction_quality_metrics(
    test: pd.DataFrame,
    predicted_median: np.ndarray,
    predicted_q95: np.ndarray,
) -> dict[str, Any]:
    actual = test["log_amount"].to_numpy()
    baseline_q95 = test["prior_user_q95"].to_numpy()
    baseline_valid = np.isfinite(baseline_q95)
    q95_loss = float(mean_pinball_loss(actual, predicted_q95, alpha=0.95))
    baseline_q95_loss = float(
        mean_pinball_loss(actual[baseline_valid], baseline_q95[baseline_valid], alpha=0.95)
    )

    detail = pd.DataFrame(
        {
            "month": test["date"].dt.to_period("M").astype(str),
            "type": test["type"].astype(str),
            "covered": actual <= predicted_q95,
        }
    )
    return {
        "q50": {
            "mae_log": float(mean_absolute_error(actual, predicted_median)),
            "rmse_log": float(mean_squared_error(actual, predicted_median) ** 0.5),
            "r2_log": float(r2_score(actual, predicted_median)),
            "pinball_loss": float(mean_pinball_loss(actual, predicted_median, alpha=0.50)),
        },
        "q95": {
            "pinball_loss": q95_loss,
            "baseline_pinball_loss": baseline_q95_loss,
            "skill_vs_baseline": float(1 - q95_loss / baseline_q95_loss),
            "coverage": float((actual <= predicted_q95).mean()),
            "absolute_coverage_error": float(abs((actual <= predicted_q95).mean() - 0.95)),
            "coverage_by_month": {
                month: float(group["covered"].mean())
                for month, group in detail.groupby("month", sort=True)
            },
            "coverage_by_type": {
                transaction_type: float(group["covered"].mean())
                for transaction_type, group in detail.groupby("type", sort=True)
            },
        },
    }


def _inference_latency_metrics(
    median_model: LGBMRegressor,
    upper_model: LGBMRegressor,
    features: pd.DataFrame,
    repeats: int = 20,
) -> dict[str, Any]:
    sample = features.head(min(1_000, len(features)))
    median_model.predict(sample)
    upper_model.predict(sample)
    durations_ms: list[float] = []
    for _ in range(repeats):
        started = time.perf_counter()
        median_model.predict(sample)
        upper_model.predict(sample)
        durations_ms.append((time.perf_counter() - started) * 1_000)
    return {
        "scope": "model_only_q50_plus_q95",
        "batch_rows": len(sample),
        "repeats": repeats,
        "median_ms_per_batch": float(np.median(durations_ms)),
        "p95_ms_per_batch": float(np.quantile(durations_ms, 0.95)),
        "median_ms_per_row_amortized": float(np.median(durations_ms) / len(sample)),
    }


def run_anomaly_experiment(
    paths: ExperimentPaths,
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
    splits = temporal_split(frame)
    if any(part.empty for part in splits.values()):
        raise ValueError("Temporal split produced an empty train, validation, or test set")

    median_model = _fit_quantile(splits["train"], splits["validation"], 0.50, random_state)
    upper_model = _fit_quantile(splits["train"], splits["validation"], 0.95, random_state)

    validation = splits["validation"]
    validation_median = median_model.predict(validation[FEATURE_COLUMNS])
    validation_q95_raw = upper_model.predict(validation[FEATURE_COLUMNS])
    calibration_offset = float(
        np.quantile(validation["log_amount"].to_numpy() - validation_q95_raw, 0.95)
    )
    validation_q95 = np.maximum(
        validation_q95_raw + calibration_offset, validation_median
    )

    test = splits["test"].copy()
    predicted_median = median_model.predict(test[FEATURE_COLUMNS])
    predicted_q95 = upper_model.predict(test[FEATURE_COLUMNS]) + calibration_offset
    predicted_q95 = np.maximum(predicted_q95, predicted_median)
    prediction_quality = _prediction_quality_metrics(test, predicted_median, predicted_q95)

    metrics: dict[str, Any] = {
        "dataset": "luisdavidtrejosrojas/cofinfad",
        "contract": "direction_only",
        "unknown_direction_excluded": True,
        "users": len(customer_ids),
        "rows": {name: len(part) for name, part in splits.items()},
        "split": {
            "train": "2023-01-01..2023-08-31",
            "validation": "2023-09-01..2023-10-31",
            "test": "2023-11-01..2023-12-31",
        },
        "test_median_mae_log": float(mean_absolute_error(test["log_amount"], predicted_median)),
        "test_q95_pinball_loss": float(
            mean_pinball_loss(test["log_amount"], predicted_q95, alpha=0.95)
        ),
        "test_q95_coverage": float((test["log_amount"].to_numpy() <= predicted_q95).mean()),
        "q95_calibration": {
            "offset_log": calibration_offset,
            "validation_coverage_raw": float(
                (validation["log_amount"].to_numpy() <= validation_q95_raw).mean()
            ),
            "validation_coverage_calibrated": float(
                (validation["log_amount"].to_numpy() <= validation_q95).mean()
            ),
        },
        "best_iterations": {
            "q50": int(median_model.best_iteration_),
            "q95": int(upper_model.best_iteration_),
        },
        "prediction_quality": prediction_quality,
        "detection": _synthetic_detection_metrics(test, predicted_q95),
        "inference_latency": _inference_latency_metrics(
            median_model, upper_model, test[FEATURE_COLUMNS]
        ),
    }

    paths.output_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "median_model": median_model,
            "upper_model": upper_model,
            "feature_columns": FEATURE_COLUMNS,
            "min_history": min_history,
            "q95_calibration_offset_log": calibration_offset,
        },
        paths.output_dir / "personalized_amount_quantiles.joblib",
    )
    (paths.output_dir / "metrics.json").write_text(
        json.dumps(metrics, indent=2), encoding="utf-8"
    )
    (paths.output_dir / "feature_schema.json").write_text(
        json.dumps({"features": FEATURE_COLUMNS}, indent=2), encoding="utf-8"
    )

    scored = test[["customer_id", "date", "type", "amount", "prior_user_q95"]].copy()
    scored["predicted_median_amount"] = np.expm1(predicted_median).clip(min=0)
    scored["predicted_q95_amount"] = np.expm1(predicted_q95).clip(min=0)
    scored["alert"] = scored["amount"] > scored["predicted_q95_amount"]
    scored.head(10_000).to_parquet(paths.output_dir / "test_scores_sample.parquet", index=False)
    return metrics
