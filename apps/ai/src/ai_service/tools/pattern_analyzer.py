"""Utility functions to analyze market data patterns for strategy suggestions."""

from __future__ import annotations

from typing import Dict, List, Union, Any

import numpy as np
import pandas as pd


def _compute_returns(df: pd.DataFrame) -> pd.Series:
    series: Any = df["close"].pct_change().fillna(0)
    if isinstance(series, pd.DataFrame):
        return series.iloc[:, 0]
    if isinstance(series, pd.Series):
        return series
    raise ValueError("Unable to compute returns series")


def _compute_trend_strength(returns: pd.Series) -> float:
    cumulative_return = (1 + returns).prod() - 1
    volatility = returns.std() * np.sqrt(252)
    if volatility == 0:
        return 0
    sharpe_like = cumulative_return / (volatility + 1e-6)
    return float(np.tanh(sharpe_like))


def _compute_mean_reversion(returns: pd.Series) -> float:
    autocorr = returns.autocorr(lag=1)
    if np.isnan(autocorr):
        return 0
    reversion_score = max(0, -autocorr)
    return float(reversion_score)


def _compute_volatility_profile(returns: pd.Series) -> Dict[str, Union[float, str]]:
    realized_vol = float(returns.std() * np.sqrt(252))
    high_vol_threshold = 0.3
    low_vol_threshold = 0.15
    if realized_vol > high_vol_threshold:
        profile = "high"
    elif realized_vol < low_vol_threshold:
        profile = "low"
    else:
        profile = "moderate"
    return {"volatility": realized_vol, "profile": profile}


def analyze_market_patterns(
    data: List[Dict[str, Union[float, int, str]]],
) -> Dict[str, Union[float, str, int]]:
    if len(data) < 30:
        return {
            "momentum_score": 0.0,
            "mean_reversion_score": 0.0,
            "volatility_profile": "insufficient_data",
        }

    df = pd.DataFrame(data)
    required_columns = {"open", "high", "low", "close", "volume"}
    if not required_columns.issubset(df.columns):
        missing = required_columns - set(df.columns)
        raise ValueError(f"Missing required columns: {missing}")

    returns = _compute_returns(df)
    momentum_score = _compute_trend_strength(returns)
    mean_reversion_score = _compute_mean_reversion(returns)
    volatility_profile = _compute_volatility_profile(returns)

    return {
        "momentum_score": momentum_score,
        "mean_reversion_score": mean_reversion_score,
        "volatility_profile": volatility_profile["profile"],
        "volatility": volatility_profile["volatility"],
        "sample_size": len(df),
    }
