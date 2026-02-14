"""LangGraph workflow for outcome interpretation."""

from __future__ import annotations

import json
from typing import Any, Dict, TypedDict

from langchain_groq import ChatGroq
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, StateGraph

from ..config import settings
from ..prompts import build_interpret_prompt


class InterpretState(TypedDict):
    summary: dict
    query: str
    result: dict
    """State passed through interpretation workflow."""


def llm_node(state: InterpretState):
    summary = state["summary"]
    query = state["query"]
    prompt = build_interpret_prompt(summary, query)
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
            "answer": (
                response.content
                if isinstance(response.content, str)
                else str(response.content)
            ),
            "relevant_metrics": summary,
            "suggestions": [],
        }

    return {"result": parsed}


def build_interpret_graph() -> Any:
    workflow = StateGraph(InterpretState)
    workflow.add_node("llm", llm_node)
    workflow.set_entry_point("llm")
    workflow.add_edge("llm", END)
    return workflow.compile(checkpointer=MemorySaver())
