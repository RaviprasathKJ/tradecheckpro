"""Utility to summarize backtest metrics for AI interpretation."""

from __future__ import annotations

from typing import Dict, List


def summarize_metrics(metrics: Dict) -> Dict:
    degradation = metrics.get("degradation", 0)
    regime_performance = metrics.get("regimePerformance", {})
    survivability = metrics.get(
        "compositeSurvivability", metrics.get("survivability", 0)
    )

    weaknesses: List[str] = []
    if degradation > 0.3:
        weaknesses.append("High degradation indicates potential overfitting")
    if regime_performance:
        bear_sharpe = regime_performance.get("bear")
        if bear_sharpe is not None and bear_sharpe < 0:
            weaknesses.append("Poor performance in bear markets")

    summary = {
        "is_return": metrics.get("isReturn"),
        "oos_return": metrics.get("oosReturn"),
        "degradation": degradation,
        "survivability": survivability,
        "regime_performance": regime_performance,
        "weaknesses": weaknesses,
    }

    return summary
