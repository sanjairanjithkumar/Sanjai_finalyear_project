"""
Monitoring router — read-only endpoints for dashboard data.
"""

from fastapi import APIRouter, HTTPException
from data.models import SessionLocal, Classification
from data import repositories as repo
from data.schemas import (
    SummaryResponse, APIKeyResult, CostPredictionResponse, ExplainResponse,
)
from services import cost_service, risk_service

router = APIRouter(tags=["monitoring"])


@router.get("/summary", response_model=SummaryResponse)
def get_summary():
    db = SessionLocal()
    try:
        counts = repo.count_keys_by_status(db)
        keys = repo.get_all_keys(db)
        total_cost = repo.total_cost(db)
        total_reqs = repo.total_requests(db)
        total_anomalies = repo.count_anomalies(db)
        avg_risk = sum(k.risk_score for k in keys) / len(keys) if keys else 0.0

        threat_count = sum(1 for k in keys if k.classification == Classification.THREAT)
        suspicious_count = sum(1 for k in keys if k.classification == Classification.SUSPICIOUS)
        safe_count = sum(1 for k in keys if k.classification == Classification.SAFE)

        return SummaryResponse(
            total_keys=counts["total"],
            active_keys=counts["active"],
            throttled_keys=counts["throttled"],
            blocked_keys=counts["blocked"],
            total_requests=total_reqs,
            total_anomalies=total_anomalies,
            total_cost=round(total_cost, 2),
            avg_risk_score=round(avg_risk, 1),
            threat_count=threat_count,
            suspicious_count=suspicious_count,
            safe_count=safe_count,
        )
    finally:
        db.close()


@router.get("/results", response_model=list[APIKeyResult])
def get_results():
    db = SessionLocal()
    try:
        keys = repo.get_all_keys(db)
        return [
            APIKeyResult(
                key=k.key,
                owner=k.owner or "unknown",
                status=k.status.value if k.status else "ACTIVE",
                risk_score=round(k.risk_score, 1),
                classification=k.classification.value if k.classification else "SAFE",
                total_requests=k.total_requests or 0,
                error_count=k.error_count or 0,
                rpm=round(k.rpm or 0, 1),
                cost_accrued=round(k.cost_accrued or 0, 4),
                last_seen=k.last_seen.isoformat() if k.last_seen else None,
            )
            for k in keys
        ]
    finally:
        db.close()


@router.get("/cost_prediction", response_model=CostPredictionResponse)
def get_cost_prediction():
    db = SessionLocal()
    try:
        return cost_service.get_cost_prediction(db)
    finally:
        db.close()


@router.get("/explain/{api_key}", response_model=ExplainResponse)
def explain(api_key: str):
    db = SessionLocal()
    try:
        result = risk_service.explain_key(db, api_key)
        if result is None:
            raise HTTPException(status_code=404, detail=f"API key {api_key} not found")
        return result
    finally:
        db.close()
