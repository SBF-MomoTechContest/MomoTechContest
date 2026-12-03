from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd


def population_stability_index(
    reference: pd.Series,
    recent: pd.Series,
    bins: int = 10,
) -> float:
    reference = pd.to_numeric(reference, errors="coerce").dropna()
    recent = pd.to_numeric(recent, errors="coerce").dropna()
    if reference.empty or recent.empty:
        return float("nan")
    edges = np.unique(reference.quantile(np.linspace(0, 1, bins + 1)).to_numpy())
    if len(edges) < 3:
        return 0.0
    edges[0], edges[-1] = -np.inf, np.inf
    ref_share = pd.cut(reference, edges, include_lowest=True).value_counts(
        normalize=True, sort=False
    )
    recent_share = pd.cut(recent, edges, include_lowest=True).value_counts(
        normalize=True, sort=False
    )
    ref_values = np.clip(ref_share.to_numpy(), 1e-6, None)
    recent_values = np.clip(recent_share.to_numpy(), 1e-6, None)
    return float(np.sum((recent_values - ref_values) * np.log(recent_values / ref_values)))


def monitoring_report(
    recent: pd.DataFrame,
    reference: pd.DataFrame | None = None,
) -> dict[str, Any]:
    required = {
        "behavior_pvalue",
        "impact_score",
        "should_alert",
        "coverage_level",
        "latency_ms",
    }
    missing = required.difference(recent.columns)
    if missing:
        raise ValueError(f"Monitoring rows missing columns: {sorted(missing)}")

    metrics: dict[str, Any] = {
        "rows": len(recent),
        "behavior_pvalue_le_5pct_rate": float(
            recent["behavior_pvalue"].le(0.05).mean()
        ),
        "alert_rate": float(recent["should_alert"].astype(bool).mean()),
        "low_coverage_rate": float(recent["coverage_level"].eq("low").mean()),
        "latency_p50_ms": float(recent["latency_ms"].median()),
        "latency_p95_ms": float(recent["latency_ms"].quantile(0.95)),
    }
    if reference is not None:
        metrics["drift"] = {
            "behavior_pvalue_psi": population_stability_index(
                reference["behavior_pvalue"], recent["behavior_pvalue"]
            ),
            "impact_score_psi": population_stability_index(
                reference["impact_score"], recent["impact_score"]
            ),
        }

    checks = {
        "latency_p95_below_1500ms": metrics["latency_p95_ms"] < 1500,
        "alert_rate_between_2_and_10pct": 0.02 <= metrics["alert_rate"] <= 0.10,
        "low_coverage_rate_below_30pct": metrics["low_coverage_rate"] < 0.30,
    }
    if reference is not None:
        checks["impact_psi_below_0_25"] = metrics["drift"]["impact_score_psi"] < 0.25
    return {"metrics": metrics, "gate": {"passed": all(checks.values()), "checks": checks}}


def feedback_summary(events: pd.DataFrame) -> dict[str, Any]:
    """Treat feedback as UX evidence, never as anomaly ground truth."""
    allowed = {"opened", "dismissed", "plan_viewed", "plan_selected", "not_relevant"}
    if "event" not in events:
        raise ValueError("Feedback events require an event column")
    unknown = set(events["event"].dropna()) - allowed
    if unknown:
        raise ValueError(f"Unknown feedback events: {sorted(unknown)}")
    counts = events["event"].value_counts().to_dict()
    reports = max(int(counts.get("opened", 0) + counts.get("dismissed", 0)), 1)
    return {
        "events": len(events),
        "counts": counts,
        "open_rate_proxy": float(counts.get("opened", 0) / reports),
        "plan_selection_rate_per_open": float(
            counts.get("plan_selected", 0) / max(counts.get("opened", 0), 1)
        ),
        "not_relevant_rate_per_open": float(
            counts.get("not_relevant", 0) / max(counts.get("opened", 0), 1)
        ),
        "allowed_use": "notification timing, wording and alert-budget experiments",
        "forbidden_use": "direct anomaly or financial-harm label",
    }
