"""
Defense router — actions (block, unblock, throttle), simulation, logs, status.
"""

from fastapi import APIRouter, HTTPException
from data.models import SessionLocal
from data import repositories as repo
from data.schemas import (
    ActionResponse, DefenseStatusResponse, DefenseRecord,
    LogsResponse, LogEntry, UsageLogEntry,
)
from services import defense_service, simulation_service
from engines import rules_engine

router = APIRouter(tags=["defense"])


@router.post("/simulate_attack")
def simulate_attack(attack_type: str = "mixed"):
    db = SessionLocal()
    try:
        if attack_type == "brute_force":
            result = simulation_service.simulate_brute_force(db)
        elif attack_type == "cost_spike":
            result = simulation_service.simulate_cost_spike(db)
        else:
            result = simulation_service.simulate_mixed_attack(db)
        return {"success": True, "result": result}
    finally:
        db.close()


@router.post("/action/block/{api_key}", response_model=ActionResponse)
def block_key(api_key: str):
    db = SessionLocal()
    try:
        return defense_service.block_key(db, api_key)
    finally:
        db.close()


@router.post("/action/unblock/{api_key}", response_model=ActionResponse)
def unblock_key(api_key: str):
    db = SessionLocal()
    try:
        return defense_service.unblock_key(db, api_key)
    finally:
        db.close()


@router.post("/action/throttle/{api_key}", response_model=ActionResponse)
def throttle_key(api_key: str):
    db = SessionLocal()
    try:
        return defense_service.throttle_key(db, api_key)
    finally:
        db.close()


@router.get("/defense_status", response_model=DefenseStatusResponse)
def get_defense_status():
    db = SessionLocal()
    try:
        keys = repo.get_all_keys(db)
        active = [k.key for k in keys if k.status and k.status.value == "ACTIVE"]
        throttled = [k.key for k in keys if k.status and k.status.value == "THROTTLED"]
        blocked = [k.key for k in keys if k.status and k.status.value == "BLOCKED"]

        actions = repo.get_recent_actions(db, limit=30)
        recent = [
            DefenseRecord(
                api_key=a.api_key,
                action=a.action.value if a.action else "",
                reason=a.reason or "",
                performed_by=a.performed_by or "system",
                timestamp=a.timestamp.isoformat() if a.timestamp else None,
            )
            for a in actions
        ]

        return DefenseStatusResponse(
            active_keys=active,
            throttled_keys=throttled,
            blocked_keys=blocked,
            recent_actions=recent,
            policy_rules=rules_engine.get_policy_rules(),
        )
    finally:
        db.close()


@router.get("/logs", response_model=LogsResponse)
def get_logs():
    db = SessionLocal()
    try:
        audit = repo.get_audit_logs(db, limit=100)
        usage = repo.get_usage_logs(db, limit=100)

        return LogsResponse(
            audit_logs=[
                LogEntry(
                    id=a.id,
                    event=a.event,
                    details=a.details or "",
                    severity=a.severity or "INFO",
                    timestamp=a.timestamp.isoformat() if a.timestamp else None,
                )
                for a in audit
            ],
            usage_logs=[
                UsageLogEntry(
                    id=u.id,
                    api_key=u.api_key,
                    endpoint=u.endpoint or "",
                    status_code=u.status_code or 200,
                    response_time_ms=round(u.response_time_ms or 0, 2),
                    cost=round(u.cost or 0, 6),
                    timestamp=u.timestamp.isoformat() if u.timestamp else None,
                    is_anomaly=u.is_anomaly or False,
                )
                for u in usage
            ],
        )
    finally:
        db.close()
