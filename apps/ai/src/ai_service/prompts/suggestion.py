"""Prompt builder for strategy suggestion agent."""

from __future__ import annotations

from textwrap import dedent


def build_strategy_prompt(characteristics: dict) -> str:
    momentum = characteristics.get("momentum_score", 0)
    reversion = characteristics.get("mean_reversion_score", 0)
    volatility_profile = characteristics.get("volatility_profile", "unknown")
    sample_size = characteristics.get("sample_size", 0)

    return dedent(
        f"""
        You are the AI strategist for TradeCheck, helping retail traders select strategy templates.

        Market characteristics from uploaded data:
        - Sample size: {sample_size} bars
        - Momentum score (trend strength): {momentum:.2f} (higher = stronger trends)
        - Mean reversion score: {reversion:.2f} (higher = more oscillation around mean)
        - Volatility profile: {volatility_profile}

        Recommend the most suitable strategy type among: momentum, mean-reversion, breakout, volatility.
        Provide reasoning referencing the characteristics above.
        Include 1-2 alternative strategies if relevant.

        Respond ONLY in valid JSON with the following schema:
        {{
            "recommended_strategy": "momentum | mean-reversion | breakout | volatility",
            "confidence": number between 0 and 1,
            "explanation": "string",
            "alternative_strategies": ["string"],
            "data_characteristics": {{
                "momentum_score": number,
                "mean_reversion_score": number,
                "volatility_profile": "string",
                "notes": "string"
            }}
        }}
        """
    ).strip()
