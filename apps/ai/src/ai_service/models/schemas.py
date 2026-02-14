"""Pydantic schemas for AI service requests/responses."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class PriceDataPoint(BaseModel):
    """Single row of OHLCV data."""

    timestamp: str | int
    open: float
    high: float
    low: float
    close: float
    volume: float


class StrategySuggestionRequest(BaseModel):
    """Payload for requesting strategy suggestions."""

    data: List[PriceDataPoint]
    columns: List[str]
    description: Optional[str] = None


class StrategySuggestionResponse(BaseModel):
    """Suggested strategy and explanation."""

    recommended_strategy: Literal[
        "momentum", "mean-reversion", "breakout", "volatility"
    ]
    confidence: float = Field(ge=0, le=1)
    explanation: str
    alternative_strategies: List[str] = Field(default_factory=list)
    data_characteristics: dict


class InterpretationRequest(BaseModel):
    """Payload for AI interpretation queries."""

    metrics: dict
    query: str
    context: Optional[dict] = None


class InterpretationResponse(BaseModel):
    """Natural language answer with supporting data."""

    answer: str
    relevant_metrics: dict
    suggestions: List[str] = Field(default_factory=list)
