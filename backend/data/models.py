"""
SQLAlchemy ORM models — SQLite-backed persistence layer.
"""

from sqlalchemy import (
    create_engine, Column, Integer, String, Float,
    DateTime, Boolean, Text, Enum as SAEnum
)
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime, timezone
import enum

from core.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ── Enums ────────────────────────────────────────────────────────────────────

class KeyStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    THROTTLED = "THROTTLED"
    BLOCKED = "BLOCKED"


class Classification(str, enum.Enum):
    SAFE = "SAFE"
    SUSPICIOUS = "SUSPICIOUS"
    THREAT = "THREAT"


class ActionType(str, enum.Enum):
    BLOCK = "BLOCK"
    UNBLOCK = "UNBLOCK"
    THROTTLE = "THROTTLE"
    AUTO_BLOCK = "AUTO_BLOCK"
    AUTO_THROTTLE = "AUTO_THROTTLE"


# ── Models ───────────────────────────────────────────────────────────────────

class APIKey(Base):
    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, autoincrement=True)
    key = Column(String(64), unique=True, nullable=False, index=True)
    owner = Column(String(128), default="unknown")
    status = Column(SAEnum(KeyStatus), default=KeyStatus.ACTIVE)
    risk_score = Column(Float, default=0.0)
    classification = Column(SAEnum(Classification), default=Classification.SAFE)
    total_requests = Column(Integer, default=0)
    error_count = Column(Integer, default=0)
    rpm = Column(Float, default=0.0)                   # requests per minute
    cost_accrued = Column(Float, default=0.0)
    last_seen = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class UsageLog(Base):
    __tablename__ = "usage_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    api_key = Column(String(64), nullable=False, index=True)
    endpoint = Column(String(256), default="/api/v1/chat")
    status_code = Column(Integer, default=200)
    response_time_ms = Column(Float, default=100.0)
    cost = Column(Float, default=0.0)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_anomaly = Column(Boolean, default=False)


class DefenseAction(Base):
    __tablename__ = "defense_actions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    api_key = Column(String(64), nullable=False, index=True)
    action = Column(SAEnum(ActionType), nullable=False)
    reason = Column(Text, default="")
    performed_by = Column(String(64), default="system")
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    event = Column(String(256), nullable=False)
    details = Column(Text, default="")
    severity = Column(String(32), default="INFO")       # INFO | WARN | CRITICAL
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))


# ── Bootstrap ────────────────────────────────────────────────────────────────

def init_db():
    """Create all tables if they don't exist."""
    Base.metadata.create_all(bind=engine)
