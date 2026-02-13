"""FastAPI application entry point for the AI service."""

from fastapi import FastAPI

from .config import settings
from .routes import ai


def create_app() -> FastAPI:
    """Initialize FastAPI application."""

    app = FastAPI(title=settings.app_name)

    @app.get("/health", tags=["health"])
    def health_check() -> dict[str, str]:
        return {"status": "ok", "service": settings.app_name}

    app.include_router(ai.router)

    return app


app = create_app()
