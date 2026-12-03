from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor, early_stopping, log_evaluation
from sklearn.metrics import mean_absolute_error, mean_pinball_loss

from .data import load_user_transactions


HORIZONS = (7, 14, 30)
QUANTILES = (0.10, 0.50, 0.90)
TARGET_KINDS = ("net", "outflow")
ROLLING_WINDOWS = (7, 14, 30, 60, 90)


@dataclass(frozen=True)
class ForecastPaths:
    transactions: Path
    eligible_users: Path
    output_dir: Path


def signed_log1p(values: np.ndarray | pd.Series) -> np.ndarray:
    array = np.asarray(values, dtype="float64")
    return np.sign(array) * np.log1p(np.abs(array))


def signed_expm1(values: np.ndarray | pd.Series) -> np.ndarray:
    array = np.asarray(values, dtype="float64")
    return np.sign(array) * np.expm1(np.abs(array))


def _forward_sum(series: pd.Series, horizon: int) -> pd.Series:
    shifted = series.shift(-1)
    return shifted.iloc[::-1].rolling(horizon, min_periods=horizon).sum().iloc[::-1]


def build_forecast_dataset(
    transactions: pd.DataFrame,
    min_history_days: int = 60,
) -> tuple[pd.DataFrame, list[str]]:
    """Create event-day cutoffs; every feature uses days strictly before the cutoff."""
    known = transactions.loc[transactions["direction"].isin(["in", "out"])].copy()
    known["date"] = pd.to_datetime(known["date"]).dt.normalize()
    known["inflow"] = np.where(known["direction"].eq("in"), known["amount"], 0.0)
    known["outflow"] = np.where(known["direction"].eq("out"), known["amount"], 0.0)
    daily = (
        known.groupby(["customer_id", "date"], as_index=False)
        .agg(
            inflow=("inflow", "sum"),
            outflow=("outflow", "sum"),
            transaction_count=("amount", "size"),
        )
        .sort_values(["customer_id", "date"])
    )

    frames: list[pd.DataFrame] = []
    for customer_id, user in daily.groupby("customer_id", sort=False):
        user = user.set_index("date")
        full_index = pd.date_range(user.index.min(), user.index.max(), freq="D")
        grid = user.reindex(full_index)
        event_day = grid["transaction_count"].notna()
        grid[["inflow", "outflow", "transaction_count"]] = grid[
            ["inflow", "outflow", "transaction_count"]
        ].fillna(0.0)
        grid["customer_id"] = int(customer_id)
        grid["date"] = full_index
        grid["net"] = grid["inflow"] - grid["outflow"]
        grid["history_days"] = np.arange(len(grid))
        grid["candidate_outflow"] = grid["outflow"]

        for window in ROLLING_WINDOWS:
            for column in ("inflow", "outflow", "net", "transaction_count"):
                grid[f"prior_{column}_{window}"] = (
                    grid[column].shift(1).rolling(window, min_periods=max(3, window // 3)).sum()
                )
            grid[f"prior_active_rate_{window}"] = (
                grid["transaction_count"].gt(0).shift(1).rolling(
                    window, min_periods=max(3, window // 3)
                ).mean()
            )
        grid["prior_net_mean_90"] = grid["net"].shift(1).rolling(90, min_periods=30).mean()
        grid["prior_net_std_30"] = grid["net"].shift(1).rolling(30, min_periods=10).std()
        grid["prior_net_std_90"] = grid["net"].shift(1).rolling(90, min_periods=30).std()

        prior_inflow_date = pd.Series(
            np.where(
                grid["inflow"].gt(0), full_index.values, np.datetime64("NaT", "ns")
            ),
            index=full_index,
        ).ffill().shift(1)
        prior_outflow_date = pd.Series(
            np.where(
                grid["outflow"].gt(0), full_index.values, np.datetime64("NaT", "ns")
            ),
            index=full_index,
        ).ffill().shift(1)
        grid["days_since_inflow"] = (grid["date"] - prior_inflow_date).dt.days
        grid["days_since_outflow"] = (grid["date"] - prior_outflow_date).dt.days

        day_of_week = grid["date"].dt.dayofweek
        day_of_month = grid["date"].dt.day
        grid["dow_sin"] = np.sin(2 * np.pi * day_of_week / 7)
        grid["dow_cos"] = np.cos(2 * np.pi * day_of_week / 7)
        grid["dom_sin"] = np.sin(2 * np.pi * (day_of_month - 1) / 31)
        grid["dom_cos"] = np.cos(2 * np.pi * (day_of_month - 1) / 31)
        grid["month_sin"] = np.sin(2 * np.pi * (grid["date"].dt.month - 1) / 12)
        grid["month_cos"] = np.cos(2 * np.pi * (grid["date"].dt.month - 1) / 12)

        for horizon in HORIZONS:
            grid[f"target_net_{horizon}"] = _forward_sum(grid["net"], horizon)
            grid[f"target_inflow_{horizon}"] = _forward_sum(grid["inflow"], horizon)
            grid[f"target_outflow_{horizon}"] = _forward_sum(grid["outflow"], horizon)

        keep = event_day & grid["history_days"].ge(min_history_days)
        frames.append(grid.loc[keep].reset_index(drop=True))

    frame = pd.concat(frames, ignore_index=True)
    target_columns = [f"target_net_{horizon}" for horizon in HORIZONS]
    frame = frame.dropna(subset=target_columns).reset_index(drop=True)
    excluded = {
        "customer_id",
        "date",
        "inflow",
        "outflow",
        "net",
        # The current-day count is only known after the transaction.  Runtime
        # scoring happens before/at transaction creation, so it must not leak
        # into the forecast.
        "transaction_count",
        "candidate_outflow",
        *[f"target_net_{h}" for h in HORIZONS],
        *[f"target_inflow_{h}" for h in HORIZONS],
        *[f"target_outflow_{h}" for h in HORIZONS],
    }
    features = [column for column in frame.columns if column not in excluded]
    return frame, features


def build_forecast_feature_row(
    history: pd.DataFrame,
    cutoff: pd.Timestamp | str,
) -> pd.DataFrame:
    """Build the exact forecast feature schema for one pre-transaction cutoff."""
    cutoff = pd.Timestamp(cutoff).normalize()
    known = history.loc[history["direction"].isin(["in", "out"])].copy()
    known["date"] = pd.to_datetime(known["date"]).dt.normalize()
    known = known.loc[known["date"] < cutoff]
    if known.empty:
        raise ValueError("Forecast inference requires prior known-direction transactions")
    known["inflow"] = np.where(known["direction"].eq("in"), known["amount"], 0.0)
    known["outflow"] = np.where(known["direction"].eq("out"), known["amount"], 0.0)
    daily = known.groupby("date", as_index=True).agg(
        inflow=("inflow", "sum"),
        outflow=("outflow", "sum"),
        transaction_count=("amount", "size"),
    )
    full_index = pd.date_range(daily.index.min(), cutoff, freq="D")
    grid = daily.reindex(full_index).fillna(0.0)
    grid["date"] = full_index
    grid["net"] = grid["inflow"] - grid["outflow"]
    grid["history_days"] = np.arange(len(grid))

    for window in ROLLING_WINDOWS:
        for column in ("inflow", "outflow", "net", "transaction_count"):
            grid[f"prior_{column}_{window}"] = (
                grid[column].shift(1).rolling(
                    window, min_periods=max(3, window // 3)
                ).sum()
            )
        grid[f"prior_active_rate_{window}"] = (
            grid["transaction_count"].gt(0).shift(1).rolling(
                window, min_periods=max(3, window // 3)
            ).mean()
        )
    grid["prior_net_mean_90"] = grid["net"].shift(1).rolling(90, min_periods=30).mean()
    grid["prior_net_std_30"] = grid["net"].shift(1).rolling(30, min_periods=10).std()
    grid["prior_net_std_90"] = grid["net"].shift(1).rolling(90, min_periods=30).std()
    inflow_dates = known.loc[known["direction"].eq("in"), "date"]
    outflow_dates = known.loc[known["direction"].eq("out"), "date"]
    grid["days_since_inflow"] = (
        cutoff - inflow_dates.max()
    ).days if not inflow_dates.empty else np.nan
    grid["days_since_outflow"] = (
        cutoff - outflow_dates.max()
    ).days if not outflow_dates.empty else np.nan

    day_of_week = grid["date"].dt.dayofweek
    day_of_month = grid["date"].dt.day
    grid["dow_sin"] = np.sin(2 * np.pi * day_of_week / 7)
    grid["dow_cos"] = np.cos(2 * np.pi * day_of_week / 7)
    grid["dom_sin"] = np.sin(2 * np.pi * (day_of_month - 1) / 31)
    grid["dom_cos"] = np.cos(2 * np.pi * (day_of_month - 1) / 31)
    grid["month_sin"] = np.sin(2 * np.pi * (grid["date"].dt.month - 1) / 12)
    grid["month_cos"] = np.cos(2 * np.pi * (grid["date"].dt.month - 1) / 12)

    excluded = {"date", "inflow", "outflow", "net", "transaction_count"}
    features = [column for column in grid.columns if column not in excluded]
    return grid.loc[[cutoff], features].reset_index(drop=True)


def _fit_quantile(
    train: pd.DataFrame,
    validation: pd.DataFrame,
    features: list[str],
    horizon: int,
    target_kind: str,
    quantile: float,
    random_state: int,
) -> LGBMRegressor:
    target = f"target_{target_kind}_{horizon}"
    model = LGBMRegressor(
        objective="quantile",
        alpha=quantile,
        n_estimators=800,
        learning_rate=0.035,
        num_leaves=31,
        max_depth=8,
        min_child_samples=150,
        subsample=0.85,
        subsample_freq=1,
        colsample_bytree=0.90,
        reg_lambda=3.0,
        reg_alpha=0.10,
        random_state=random_state,
        n_jobs=-1,
        verbosity=-1,
    )
    model.fit(
        train[features],
        signed_log1p(train[target]),
        eval_X=validation[features],
        eval_y=signed_log1p(validation[target]),
        callbacks=[early_stopping(70, verbose=False), log_evaluation(0)],
    )
    params = model.get_params()
    params["n_estimators"] = max(1, int(model.best_iteration_))
    refit = LGBMRegressor(**params)
    combined = pd.concat([train, validation], ignore_index=True)
    refit.fit(combined[features], signed_log1p(combined[target]))
    return refit


def _calibrate_interval(
    actual: np.ndarray,
    q10: np.ndarray,
    q50: np.ndarray,
    q90: np.ndarray,
) -> dict[str, float]:
    lower = np.minimum(q10, q90)
    upper = np.maximum(q10, q90)
    scores = np.maximum(lower - actual, actual - upper)
    return {
        "interval_offset": float(np.quantile(scores, 0.80, method="higher")),
        "median_offset": float(np.median(actual - q50)),
    }


def evaluate_forecast_robustness(scored: pd.DataFrame) -> dict[str, Any]:
    """Check calibrated interval stability across chronological test weeks."""
    frame = scored.copy()
    frame["week"] = pd.to_datetime(frame["date"]).dt.to_period("W").astype(str)
    metrics: dict[str, Any] = {}
    checks: dict[str, bool] = {}
    for target_kind in TARGET_KINDS:
        metrics[target_kind] = {}
        for horizon in HORIZONS:
            rows = []
            for week, group in frame.groupby("week", sort=True):
                actual = group[f"actual_{target_kind}_{horizon}"]
                covered = actual.between(
                    group[f"q10_{target_kind}_{horizon}"],
                    group[f"q90_{target_kind}_{horizon}"],
                )
                rows.append(
                    {
                        "week": week,
                        "rows": len(group),
                        "coverage": float(covered.mean()),
                        "median_absolute_error": float(
                            (actual - group[f"q50_{target_kind}_{horizon}"]).abs().median()
                        ),
                    }
                )
            coverages = np.asarray([row["coverage"] for row in rows])
            key = f"h{horizon}"
            metrics[target_kind][key] = {
                "weeks": rows,
                "coverage_min": float(coverages.min()),
                "coverage_max": float(coverages.max()),
                "coverage_range": float(coverages.max() - coverages.min()),
            }
            checks[f"{target_kind}_{key}_weekly_coverage_min_65pct"] = bool(
                coverages.min() >= 0.65
            )
            checks[f"{target_kind}_{key}_weekly_coverage_max_95pct"] = bool(
                coverages.max() <= 0.95
            )
    return {"metrics": metrics, "gate": {"passed": all(checks.values()), "checks": checks}}


def run_forecast_experiment(
    paths: ForecastPaths,
    max_users: int | None = None,
    random_state: int = 42,
) -> dict[str, Any]:
    eligible = pd.read_csv(paths.eligible_users)
    if max_users is not None:
        eligible = eligible.head(max_users)
    customer_ids = set(eligible["customer_id"].astype(int))
    transactions = load_user_transactions(paths.transactions, customer_ids)
    dataset, features = build_forecast_dataset(transactions)

    train = dataset.loc[dataset["date"] < "2023-09-01"].copy()
    validation = dataset.loc[
        (dataset["date"] >= "2023-09-01") & (dataset["date"] < "2023-10-01")
    ].copy()
    calibration = dataset.loc[
        (dataset["date"] >= "2023-10-01") & (dataset["date"] < "2023-11-01")
    ].copy()
    test = dataset.loc[dataset["date"] >= "2023-11-01"].copy()
    if any(part.empty for part in (train, validation, calibration, test)):
        raise ValueError("Forecast temporal split contains an empty partition")

    models: dict[str, LGBMRegressor] = {}
    calibration_params: dict[str, dict[str, float]] = {}
    metrics: dict[str, Any] = {kind: {} for kind in TARGET_KINDS}
    scored = test[["customer_id", "date", "candidate_outflow"]].copy()

    for target_kind in TARGET_KINDS:
        for horizon in HORIZONS:
            horizon_models: dict[float, LGBMRegressor] = {}
            for quantile in QUANTILES:
                model = _fit_quantile(
                    train,
                    validation,
                    features,
                    horizon,
                    target_kind,
                    quantile,
                    random_state + horizon + int(quantile * 100),
                )
                key = f"{target_kind}_h{horizon}_q{int(quantile * 100)}"
                models[key] = model
                horizon_models[quantile] = model

            calibration_predictions = {
                quantile: horizon_models[quantile].predict(calibration[features])
                for quantile in QUANTILES
            }
            target_column = f"target_{target_kind}_{horizon}"
            params = _calibrate_interval(
                signed_log1p(calibration[target_column]),
                calibration_predictions[0.10],
                calibration_predictions[0.50],
                calibration_predictions[0.90],
            )
            calibration_params[f"{target_kind}_{horizon}"] = params

            raw = {
                quantile: horizon_models[quantile].predict(test[features])
                for quantile in QUANTILES
            }
            lower_t = np.minimum(raw[0.10], raw[0.90]) - params["interval_offset"]
            upper_t = np.maximum(raw[0.10], raw[0.90]) + params["interval_offset"]
            median_t = raw[0.50] + params["median_offset"]
            lower = signed_expm1(lower_t)
            median = signed_expm1(median_t)
            upper = signed_expm1(upper_t)
            actual = test[target_column].to_numpy()
            actual_t = signed_log1p(actual)
            if target_kind == "net":
                naive = test["prior_net_mean_90"].fillna(0).to_numpy() * horizon
            else:
                naive = test["prior_outflow_90"].fillna(0).to_numpy() / 90 * horizon
            model_mae = float(mean_absolute_error(actual_t, median_t))
            naive_mae = float(mean_absolute_error(actual_t, signed_log1p(naive)))
            coverage = float(((actual >= lower) & (actual <= upper)).mean())
            metrics[target_kind][str(horizon)] = {
                "rows": len(test),
                "q50_mae_signed_log": model_mae,
                "naive_mae_signed_log": naive_mae,
                "q50_skill_vs_naive": float(1 - model_mae / naive_mae),
                "q10_pinball_signed_log": float(
                    mean_pinball_loss(actual_t, lower_t, alpha=0.10)
                ),
                "q90_pinball_signed_log": float(
                    mean_pinball_loss(actual_t, upper_t, alpha=0.90)
                ),
                "interval_80_coverage": coverage,
                "interval_coverage_error": float(abs(coverage - 0.80)),
                "median_absolute_error_amount": float(np.median(np.abs(actual - median))),
                "median_interval_width_amount": float(np.median(upper - lower)),
            }
            scored[f"actual_{target_kind}_{horizon}"] = actual
            scored[f"q10_{target_kind}_{horizon}"] = lower
            scored[f"q50_{target_kind}_{horizon}"] = median
            scored[f"q90_{target_kind}_{horizon}"] = upper

    checks = {
        f"{kind}_h{h}_coverage_between_75_and_90pct": 0.75
        <= metrics[kind][str(h)]["interval_80_coverage"]
        <= 0.90
        for kind in TARGET_KINDS
        for h in HORIZONS
    }
    for kind in TARGET_KINDS:
        checks[f"{kind}_positive_skill_on_at_least_two_horizons"] = sum(
            metrics[kind][str(h)]["q50_skill_vs_naive"] > 0 for h in HORIZONS
        ) >= 2
    result = {
        "dataset": "luisdavidtrejosrojas/cofinfad",
        "known_direction_only": True,
        "users": len(customer_ids),
        "rows": {
            "train": len(train),
            "validation": len(validation),
            "calibration": len(calibration),
            "test": len(test),
        },
        "features": features,
        "metrics": metrics,
        "gate": {"passed": bool(all(checks.values())), "checks": checks},
    }
    result["robustness"] = evaluate_forecast_robustness(scored)
    paths.output_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "models": models,
            "calibration": calibration_params,
            "features": features,
            "horizons": HORIZONS,
            "quantiles": QUANTILES,
            "target_kinds": TARGET_KINDS,
            "known_direction_only": True,
        },
        paths.output_dir / "forecast_bundle.joblib",
    )
    (paths.output_dir / "forecast_metrics.json").write_text(
        json.dumps(result, indent=2), encoding="utf-8"
    )
    scored.to_parquet(paths.output_dir / "forecast_test_predictions.parquet", index=False)
    return result
