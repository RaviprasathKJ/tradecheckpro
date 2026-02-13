"""LangGraph workflow for strategy suggestion."""

from __future__ import annotations

import json
from typing import Any, Dict, TypedDict

from langchain_groq import ChatGroq
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, StateGraph

from ..config import settings
from ..prompts import build_strategy_prompt


class StrategyState(TypedDict):
    characteristics: dict


def llm_node(state: StrategyState):
    characteristics = state["characteristics"]
    prompt = build_strategy_prompt(characteristics)
    llm = ChatGroq(
        api_key=settings.GROQ_API_KEY, model=settings.groq_model, temperature=0.2
    )
    response = llm.invoke(prompt)
    try:
        content = (
            response.content
            if isinstance(response.content, str)
            else response.content[0]["text"]
        )
        parsed = json.loads(content)
    except Exception:
        parsed = {
            "recommended_strategy": "momentum",
            "confidence": 0.5,
            "explanation": (
                response.content
                if isinstance(response.content, str)
                else str(response.content)
            ),
            "alternative_strategies": [],
            "data_characteristics": characteristics,
        }

    return {"result": parsed}


def build_strategy_graph() -> Any:
    workflow = StateGraph(StrategyState)
    workflow.add_node("llm", llm_node)
    workflow.set_entry_point("llm")
    workflow.add_edge("llm", END)
    return workflow.compile(checkpointer=MemorySaver())
