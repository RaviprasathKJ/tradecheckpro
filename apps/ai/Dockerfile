FROM ghcr.io/astral-sh/uv:python3.11-bookworm AS base

WORKDIR /app

# Copy dependency manifests first for better layer caching
COPY pyproject.toml uv.lock README.md ./

COPY src ./src

# Install the virtual environment with all production deps
RUN uv sync --frozen --no-dev

# Copy application source

ENV PYTHONPATH=/app/src \
    PORT=8081

EXPOSE 8081

CMD ["uv", "run", "uvicorn", "ai_service.main:app", "--host", "0.0.0.0", "--port", "8081"]
