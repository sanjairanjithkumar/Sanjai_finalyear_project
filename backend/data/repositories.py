"""
Database repository layer — all DB operations go through here.
"""

from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone

from data.models import (
    SessionLocal, APIKey, UsageLog, DefenseAction, AuditLog,
    KeyStatus, Classification, ActionType,
)


def get_db() -> Session:
    """Yield a database session."""
    db = SessionLocal()
    try:
        return db
    except Exception:
        db.close()
        raise


# ── API Keys ─────────────────────────────────────────────────────────────────

def get_all_keys(db: Session) -> List[APIKey]:
    return db.query(APIKey).order_by(APIKey.risk_score.desc()).all()


def get_key(db: Session, key: str) -> Optional[APIKey]:
    return db.query(APIKey).filter(APIKey.key == key).first()


def upsert_key(db: Session, key: str, **kwargs) -> APIKey:
    obj = get_key(db, key)
    if obj is None:
        obj = APIKey(key=key, **kwargs)
        db.add(obj)
    else:
        for k, v in kwargs.items():
            setattr(obj, k, v)
    obj.last_seen = datetime.now(timezone.utc)
    db.commit()
    db.refresh(obj)
    return obj


def update_key_status(db: Session, key: str, status: KeyStatus) -> Optional[APIKey]:
    obj = get_key(db, key)
    if obj is None:
        return None
    obj.status = status
    db.commit()
    db.refresh(obj)
    return obj


def update_key_risk(
    db: Session, key: str,
    risk_score: float, classification: Classification,
    rpm: float = 0.0, error_count: int = 0,
    total_requests: int = 0, cost_accrued: float = 0.0,
) -> Optional[APIKey]:
    obj = get_key(db, key)
    if obj is None:
        return None
    obj.risk_score = risk_score
    obj.classification = classification
    obj.rpm = rpm
    obj.error_count = error_count
    obj.total_requests = total_requests
    obj.cost_accrued = cost_accrued
    obj.last_seen = datetime.now(timezone.utc)
    db.commit()
    db.refresh(obj)
    return obj


def count_keys_by_status(db: Session) -> dict:
    all_keys = db.query(APIKey).all()
    return {
        "total": len(all_keys),
        "active": sum(1 for k in all_keys if k.status == KeyStatus.ACTIVE),
        "throttled": sum(1 for k in all_keys if k.status == KeyStatus.THROTTLED),
        "blocked": sum(1 for k in all_keys if k.status == KeyStatus.BLOCKED),
    }


# ── Usage Logs ───────────────────────────────────────────────────────────────

def add_usage_log(db: Session, **kwargs) -> UsageLog:
    log = UsageLog(**kwargs)
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def get_usage_logs(db: Session, limit: int = 200) -> List[UsageLog]:
    return db.query(UsageLog).order_by(UsageLog.timestamp.desc()).limit(limit).all()


def get_usage_logs_for_key(db: Session, key: str, limit: int = 500) -> List[UsageLog]:
    return (
        db.query(UsageLog)
        .filter(UsageLog.api_key == key)
        .order_by(UsageLog.timestamp.desc())
        .limit(limit)
        .all()
    )


def count_anomalies(db: Session) -> int:
    return db.query(UsageLog).filter(UsageLog.is_anomaly == True).count()


def total_requests(db: Session) -> int:
    return db.query(UsageLog).count()


def total_cost(db: Session) -> float:
    from sqlalchemy import func
    result = db.query(func.sum(UsageLog.cost)).scalar()
    return float(result) if result else 0.0


# ── Defense Actions ──────────────────────────────────────────────────────────

def add_defense_action(db: Session, **kwargs) -> DefenseAction:
    action = DefenseAction(**kwargs)
    db.add(action)
    db.commit()
    db.refresh(action)
    return action


def get_recent_actions(db: Session, limit: int = 50) -> List[DefenseAction]:
    return (
        db.query(DefenseAction)
        .order_by(DefenseAction.timestamp.desc())
        .limit(limit)
        .all()
    )


def count_actions_by_type(db: Session) -> dict:
    actions = db.query(DefenseAction).all()
    block_types = {ActionType.BLOCK, ActionType.AUTO_BLOCK}
    throttle_types = {ActionType.THROTTLE, ActionType.AUTO_THROTTLE}
    return {
        "blocks": sum(1 for a in actions if a.action in block_types),
        "throttles": sum(1 for a in actions if a.action in throttle_types),
        "unblocks": sum(1 for a in actions if a.action == ActionType.UNBLOCK),
    }


# ── Audit Logs ───────────────────────────────────────────────────────────────

def add_audit_log(db: Session, event: str, details: str = "", severity: str = "INFO") -> AuditLog:
    log = AuditLog(event=event, details=details, severity=severity)
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def get_audit_logs(db: Session, limit: int = 100) -> List[AuditLog]:
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(limit).all()
