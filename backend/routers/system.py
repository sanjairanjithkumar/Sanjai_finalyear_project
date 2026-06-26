"""
System router — health, system metrics, environment info.
"""

import os
import time
import logging
from fastapi import APIRouter
from data.models import SessionLocal
from data import repositories as repo
from data.schemas import HealthResponse, SystemMetricsResponse
from core.config import settings

router = APIRouter(tags=["system"])
logger = logging.getLogger(__name__)

_start_time = time.time()


@router.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="healthy",
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
    )


@router.get("/system_metrics", response_model=SystemMetricsResponse)
def system_metrics():
    db = SessionLocal()
    try:
        uptime = time.time() - _start_time
        total_reqs = repo.total_requests(db)
        anomalies = repo.count_anomalies(db)
        action_counts = repo.count_actions_by_type(db)

        # Get DB file size
        db_size_kb = 0.0
        db_path = settings.DATABASE_URL.replace("sqlite:///", "")
        if os.path.exists(db_path):
            db_size_kb = os.path.getsize(db_path) / 1024.0

        # Get last analysis time from audit logs
        audit = repo.get_audit_logs(db, limit=1)
        last_analysis = audit[0].timestamp.isoformat() if audit else None

        return SystemMetricsResponse(
            status="healthy",
            environment=settings.ENVIRONMENT,
            uptime_seconds=round(uptime, 1),
            total_requests_processed=total_reqs,
            total_attacks_detected=anomalies,
            total_blocks=action_counts.get("blocks", 0),
            total_throttles=action_counts.get("throttles", 0),
            db_size_kb=round(db_size_kb, 2),
            last_analysis=last_analysis,
        )
    finally:
        db.close()
