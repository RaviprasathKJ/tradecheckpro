"""Configuration settings for the AI service."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    app_name: str = "TradeCheck AI Service"
    api_prefix: str = "/api"
    GROQ_API_KEY: str
    groq_model: str = "llama-3.1-70b-versatile"
    log_level: str = "INFO"


settings = Settings()


def get_settings() -> Settings:
    """Helper to retrieve settings instance."""

    return settings
