"""
Rule-based threat detection engine.
Deterministic scoring based on configurable thresholds.
"""

import logging
from typing import Dict, List

logger = logging.getLogger(__name__)


# ── Thresholds ───────────────────────────────────────────────────────────────

RULES: List[Dict] = [
    {
        "name": "high_rpm",
        "description": "Requests per minute exceeds safe limit",
        "field": "rpm",
        "operator": ">",
        "threshold": 100,
        "score_contribution": 25,
    },
    {
        "name": "high_error_rate",
        "description": "Error rate exceeds 30%",
        "field": "error_rate",
        "operator": ">",
        "threshold": 0.30,
        "score_contribution": 20,
    },
    {
        "name": "cost_spike",
        "description": "Cost accrued exceeds $20",
        "field": "cost_accrued",
        "operator": ">",
        "threshold": 20.0,
        "score_contribution": 20,
    },
    {
        "name": "burst_requests",
        "description": "Total requests exceed 5000 in analysis window",
        "field": "total_requests",
        "operator": ">",
        "threshold": 5000,
        "score_contribution": 15,
    },
    {
        "name": "slow_response",
        "description": "Average response time exceeds 2000ms",
        "field": "avg_response_time",
        "operator": ">",
        "threshold": 2000,
        "score_contribution": 10,
    },
    {
        "name": "anomaly_flag",
        "description": "ML anomaly engine flagged this key",
        "field": "anomaly_score",
        "operator": ">",
        "threshold": 0.6,
        "score_contribution": 10,
    },
]


def evaluate(metrics: Dict) -> Dict:
    """
    Evaluate all rules against the given metrics dict.
    Returns:
        {
            "rule_score": float,        # 0-100
            "triggered_rules": [...],   # list of triggered rule dicts
            "breakdown": [...]          # factor/contribution/detail list
        }
    """
    try:
        score = 0.0
        triggered = []
        breakdown = []

        for rule in RULES:
            field = rule["field"]
            value = metrics.get(field, 0)

            # Sanitize
            try:
                value = float(value) if value is not None else 0.0
            except (TypeError, ValueError):
                value = 0.0

            threshold = rule["threshold"]
            op = rule["operator"]

            fired = False
            if op == ">" and value > threshold:
                fired = True
            elif op == ">=" and value >= threshold:
                fired = True
            elif op == "<" and value < threshold:
                fired = True

            if fired:
                score += rule["score_contribution"]
                triggered.append(rule)
                breakdown.append({
                    "factor": rule["name"],
                    "contribution": rule["score_contribution"],
                    "detail": f'{rule["description"]} (value={value:.2f}, threshold={threshold})',
                })

        score = min(score, 100.0)

        return {
            "rule_score": score,
            "triggered_rules": triggered,
            "breakdown": breakdown,
        }
    except Exception as e:
        logger.error("Rules engine evaluation failed: %s", e)
        return {"rule_score": 0.0, "triggered_rules": [], "breakdown": []}


def classify(risk_score: float) -> str:
    """Classify based on final risk score."""
    if risk_score >= 80:
        return "THREAT"
    elif risk_score >= 50:
        return "SUSPICIOUS"
    return "SAFE"


def get_policy_rules() -> List[Dict]:
    """Return a human-readable policy rules list."""
    return [
        {"rule": "Auto-Throttle", "condition": "risk_score >= 60", "action": "Throttle API key automatically"},
        {"rule": "Auto-Block", "condition": "risk_score >= 80", "action": "Block API key automatically"},
        {"rule": "Cost Alert", "condition": "cost > $50/hour", "action": "Flag for review"},
        {"rule": "RPM Limit", "condition": "rpm > 100", "action": "Contribute to risk score (+25)"},
        {"rule": "Error Rate", "condition": "error_rate > 30%", "action": "Contribute to risk score (+20)"},
    ]
