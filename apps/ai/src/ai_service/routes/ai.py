"""API routes for AI interactions."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from uuid import uuid4

from ..agents import build_interpret_graph, build_strategy_graph
from ..config import settings
from ..models.schemas import (
    InterpretationRequest,
    InterpretationResponse,
    StrategySuggestionRequest,
    StrategySuggestionResponse,
)
from ..tools import analyze_market_patterns, summarize_metrics


router = APIRouter(prefix=f"{settings.api_prefix}/ai", tags=["ai"])

strategy_graph = build_strategy_graph()
interpret_graph = build_interpret_graph()


@router.post("/suggest-strategy", response_model=StrategySuggestionResponse)
async def suggest_strategy(
    payload: StrategySuggestionRequest,
) -> StrategySuggestionResponse:
    try:
        data_dicts = [point.model_dump() for point in payload.data]
        characteristics = analyze_market_patterns(data_dicts)
        result = strategy_graph.invoke(
            {"characteristics": characteristics},
            config={"configurable": {"thread_id": f"suggest-{uuid4()}"}},
        )
        output = result.get("result") or {}

        return StrategySuggestionResponse(
            recommended_strategy=output.get("recommended_strategy", "momentum"),
            confidence=float(max(0.0, min(1.0, output.get("confidence", 0.6)))),
            explanation=output.get("explanation", ""),
            alternative_strategies=output.get("alternative_strategies", []) or [],
            data_characteristics=output.get("data_characteristics", characteristics)
            or characteristics,
        )
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/interpret", response_model=InterpretationResponse)
async def interpret_results(payload: InterpretationRequest) -> InterpretationResponse:
    try:
        summary = summarize_metrics(payload.metrics)
        state = {"summary": summary, "query": payload.query}
        result = interpret_graph.invoke(
            state,
            config={"configurable": {"thread_id": f"interpret-{uuid4()}"}},
        )
        output = result.get("result") or {}

        return InterpretationResponse(
            answer=output.get("answer", "Unable to generate explanation."),
            relevant_metrics=output.get("relevant_metrics", summary),
            suggestions=output.get("suggestions", []) or [],
        )
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=str(exc)) from exc
