/**
 * Central API service layer — all backend communication goes through here.
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const api = axios.create({
    baseURL: API_BASE,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
});

// ── Types ──────────────────────────────────────────────────────

export interface Summary {
    total_keys: number;
    active_keys: number;
    throttled_keys: number;
    blocked_keys: number;
    total_requests: number;
    total_anomalies: number;
    total_cost: number;
    avg_risk_score: number;
    threat_count: number;
    suspicious_count: number;
    safe_count: number;
}

export interface APIKeyResult {
    key: string;
    owner: string;
    status: string;
    risk_score: number;
    classification: string;
    total_requests: number;
    error_count: number;
    rpm: number;
    cost_accrued: number;
    last_seen: string | null;
}

export interface CostDataPoint {
    timestamp: string;
    actual_cost: number;
    predicted_cost?: number;
}

export interface CostPrediction {
    current_total_cost: number;
    predicted_next_hour_cost: number;
    cost_trend: string;
    spike_alert: boolean;
    data_points: CostDataPoint[];
}

export interface ScoreBreakdown {
    factor: string;
    contribution: number;
    detail: string;
}

export interface ExplainResult {
    api_key: string;
    risk_score: number;
    classification: string;
    reason: string;
    breakdown: ScoreBreakdown[];
}

export interface DefenseRecord {
    api_key: string;
    action: string;
    reason: string;
    performed_by: string;
    timestamp: string | null;
}

export interface DefenseStatus {
    active_keys: string[];
    throttled_keys: string[];
    blocked_keys: string[];
    recent_actions: DefenseRecord[];
    policy_rules: { rule: string; condition: string; action: string }[];
}

export interface LogEntry {
    id: number;
    event: string;
    details: string;
    severity: string;
    timestamp: string | null;
}

export interface UsageLogEntry {
    id: number;
    api_key: string;
    endpoint: string;
    status_code: number;
    response_time_ms: number;
    cost: number;
    timestamp: string | null;
    is_anomaly: boolean;
}

export interface LogsData {
    audit_logs: LogEntry[];
    usage_logs: UsageLogEntry[];
}

export interface SystemMetrics {
    status: string;
    environment: string;
    uptime_seconds: number;
    total_requests_processed: number;
    total_attacks_detected: number;
    total_blocks: number;
    total_throttles: number;
    db_size_kb: number;
    last_analysis: string | null;
}

export interface HealthData {
    status: string;
    version: string;
    environment: string;
}

export interface ActionResult {
    success: boolean;
    message: string;
    api_key: string;
    action: string;
}

// ── API Calls ──────────────────────────────────────────────────

export const fetchHealth = () => api.get<HealthData>('/health');
export const fetchSummary = () => api.get<Summary>('/summary');
export const fetchResults = () => api.get<APIKeyResult[]>('/results');
export const fetchCostPrediction = () => api.get<CostPrediction>('/cost_prediction');
export const fetchExplain = (key: string) => api.get<ExplainResult>(`/explain/${key}`);
export const fetchDefenseStatus = () => api.get<DefenseStatus>('/defense_status');
export const fetchLogs = () => api.get<LogsData>('/logs');
export const fetchSystemMetrics = () => api.get<SystemMetrics>('/system_metrics');

export const simulateAttack = (type: string = 'mixed') =>
    api.post('/simulate_attack', null, { params: { attack_type: type } });

export const blockKey = (key: string) => api.post<ActionResult>(`/action/block/${key}`);
export const unblockKey = (key: string) => api.post<ActionResult>(`/action/unblock/${key}`);
export const throttleKey = (key: string) => api.post<ActionResult>(`/action/throttle/${key}`);

export default api;
