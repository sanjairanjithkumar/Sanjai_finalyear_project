"""
Application configuration — environment-based settings using Pydantic.
"""

from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    # ── App ───────────────────────────────────────────────
    APP_NAME: str = "AI API Security Platform"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    ENVIRONMENT: str = "local"                       # local | azure

    # ── Server ────────────────────────────────────────────
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # ── Database ──────────────────────────────────────────
    DATABASE_URL: str = "sqlite:///./security_platform.db"

    # ── CORS ──────────────────────────────────────────────
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    # ── Scheduler ─────────────────────────────────────────
    ANALYSIS_INTERVAL_SECONDS: int = 30              # how often to re-analyze
    SIMULATION_SEED_ON_START: bool = True             # seed demo data at boot

    # ── Defense policy thresholds ─────────────────────────
    THROTTLE_THRESHOLD: int = 60
    BLOCK_THRESHOLD: int = 80

    # ── Cost ──────────────────────────────────────────────
    COST_PER_REQUEST: float = 0.002                  # $ per API call
    COST_ALERT_THRESHOLD: float = 50.0               # $ alert threshold

    # ── ML ────────────────────────────────────────────────
    ANOMALY_CONTAMINATION: float = 0.15

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
