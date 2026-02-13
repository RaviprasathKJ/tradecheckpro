"""Prompt builder for outcome interpretation agent."""

from __future__ import annotations

from textwrap import dedent


def build_interpret_prompt(metrics_summary: dict, user_query: str) -> str:
    degradation = metrics_summary.get("degradation")
    survivability = metrics_summary.get("survivability")
    regime = metrics_summary.get("regime_performance", {})
    weaknesses = metrics_summary.get("weaknesses", [])

    regime_lines = (
        "\n".join(
            f"- {name.title()} Sharpe: {value:.2f}"
            for name, value in regime.items()
            if value is not None
        )
        or "- No regime data provided"
    )

    weakness_lines = (
        "\n".join(f"- {msg}" for msg in weaknesses)
        or "- No obvious weaknesses detected"
    )

    return dedent(
        f"""
        You are the AI interpretation assistant for TradeCheck.
        A user asked: "{user_query}"

        Key metrics:
        - Degradation (IS→OOS): {degradation}
        - Survivability: {survivability}
        {regime_lines}

        Potential weaknesses:
        {weakness_lines}

        Provide a concise explanation directly answering the question.
        Reference specific metrics numerically.
        Offer 1-2 actionable suggestions for improvement.

        Respond ONLY in valid JSON with the following structure:
        {{
            "answer": "string",
            "relevant_metrics": {{ ... }},
            "suggestions": ["string"]
        }}
        """
    ).strip()
