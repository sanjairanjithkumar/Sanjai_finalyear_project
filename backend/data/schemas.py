"""
Pydantic schemas for API request/response serialization.
"""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# ── Summary ──────────────────────────────────────────────────────────────────

class SummaryResponse(BaseModel):
    total_keys: int = 0
    active_keys: int = 0
    throttled_keys: int = 0
    blocked_keys: int = 0
    total_requests: int = 0
    total_anomalies: int = 0
    total_cost: float = 0.0
    avg_risk_score: float = 0.0
    threat_count: int = 0
    suspicious_count: int = 0
    safe_count: int = 0


# ── API Key Result ───────────────────────────────────────────────────────────

class APIKeyResult(BaseModel):
    key: str
    owner: str
    status: str
    risk_score: float
    classification: str
    total_requests: int
    error_count: int
    rpm: float
    cost_accrued: float
    last_seen: Optional[str] = None


# ── Cost Prediction ──────────────────────────────────────────────────────────

class CostDataPoint(BaseModel):
    timestamp: str
    actual_cost: float
    predicted_cost: Optional[float] = None


class CostPredictionResponse(BaseModel):
    current_total_cost: float = 0.0
    predicted_next_hour_cost: float = 0.0
    cost_trend: str = "stable"                       # stable | rising | spiking
    spike_alert: bool = False
    data_points: List[CostDataPoint] = []


# ── Explanation ──────────────────────────────────────────────────────────────

class ScoreBreakdown(BaseModel):
    factor: str
    contribution: float
    detail: str


class ExplainResponse(BaseModel):
    api_key: str
    risk_score: float
    classification: str
    reason: str
    breakdown: List[ScoreBreakdown] = []


# ── Defense Status ───────────────────────────────────────────────────────────

class DefenseRecord(BaseModel):
    api_key: str
    action: str
    reason: str
    performed_by: str
    timestamp: Optional[str] = None


class DefenseStatusResponse(BaseModel):
    active_keys: List[str] = []
    throttled_keys: List[str] = []
    blocked_keys: List[str] = []
    recent_actions: List[DefenseRecord] = []
    policy_rules: List[dict] = []


# ── Logs ─────────────────────────────────────────────────────────────────────

class LogEntry(BaseModel):
    id: int
    event: str
    details: str
    severity: str
    timestamp: Optional[str] = None


class UsageLogEntry(BaseModel):
    id: int
    api_key: str
    endpoint: str
    status_code: int
    response_time_ms: float
    cost: float
    timestamp: Optional[str] = None
    is_anomaly: bool = False


class LogsResponse(BaseModel):
    audit_logs: List[LogEntry] = []
    usage_logs: List[UsageLogEntry] = []


# ── System ───────────────────────────────────────────────────────────────────

class SystemMetricsResponse(BaseModel):
    status: str = "healthy"
    environment: str = "local"
    uptime_seconds: float = 0.0
    total_requests_processed: int = 0
    total_attacks_detected: int = 0
    total_blocks: int = 0
    total_throttles: int = 0
    db_size_kb: float = 0.0
    last_analysis: Optional[str] = None


# ── Action Response ──────────────────────────────────────────────────────────

class ActionResponse(BaseModel):
    success: bool
    message: str
    api_key: str
    action: str


# ── Health ───────────────────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str = "healthy"
    version: str = "1.0.0"
    environment: str = "local"
