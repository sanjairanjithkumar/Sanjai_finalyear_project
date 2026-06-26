"""
Hybrid detection service — combines ML anomaly engine + rules engine.
"""

import numpy as np
import logging
from typing import Dict, List
from sqlalchemy.orm import Session

from data import repositories as repo
from engines import anomaly_engine, rules_engine
from core.config import settings

logger = logging.getLogger(__name__)


def build_feature_matrix(db: Session) -> tuple:
    """
    Build a feature matrix from usage logs grouped by API key.
    Returns (feature_matrix: np.ndarray, key_list: List[str], metrics_map: dict).
    """
    keys = repo.get_all_keys(db)
    if not keys:
        return np.array([]).reshape(0, 5), [], {}

    feature_rows = []
    key_list = []
    metrics_map = {}

    for k in keys:
        logs = repo.get_usage_logs_for_key(db, k.key, limit=500)
        total = len(logs)
        errors = sum(1 for l in logs if l.status_code >= 400) if logs else 0
        error_rate = errors / total if total > 0 else 0.0
        avg_rt = np.mean([l.response_time_ms for l in logs]) if logs else 0.0
        total_cost = sum(l.cost for l in logs) if logs else 0.0

        # Compute RPM (requests in last 60s equivalent)
        rpm = k.rpm if k.rpm else 0.0

        row = [rpm, error_rate, total_cost, float(total), avg_rt]
        feature_rows.append(row)
        key_list.append(k.key)
        metrics_map[k.key] = {
            "rpm": rpm,
            "error_rate": error_rate,
            "cost_accrued": total_cost,
            "total_requests": total,
            "avg_response_time": avg_rt,
            "error_count": errors,
        }

    matrix = np.array(feature_rows, dtype=np.float64)
    matrix = np.nan_to_num(matrix, nan=0.0, posinf=0.0, neginf=0.0)
    return matrix, key_list, metrics_map


def run_detection(db: Session) -> List[Dict]:
    """
    Run full hybrid detection: train ML model, score all keys, apply rules.
    Returns list of per-key result dicts.
    """
    try:
        matrix, key_list, metrics_map = build_feature_matrix(db)
        if len(key_list) == 0:
            return []

        # Train anomaly model
        anomaly_engine.train_model(matrix)

        # Get ML anomaly scores
        anomaly_scores = anomaly_engine.predict(matrix)

        results = []
        for i, key in enumerate(key_list):
            metrics = metrics_map[key]
            ml_score = anomaly_scores[i] if i < len(anomaly_scores) else 0.0
            metrics["anomaly_score"] = ml_score

            # Rule-based evaluation
            rule_result = rules_engine.evaluate(metrics)
            rule_score = rule_result["rule_score"]

            # Hybrid score: 60% rules + 40% ML (scaled to 100)
            hybrid_score = 0.6 * rule_score + 0.4 * (ml_score * 100)
            hybrid_score = min(max(round(hybrid_score, 1), 0), 100)

            classification = rules_engine.classify(hybrid_score)

            results.append({
                "key": key,
                "risk_score": hybrid_score,
                "classification": classification,
                "anomaly_score": ml_score,
                "rule_score": rule_score,
                "breakdown": rule_result["breakdown"],
                "metrics": metrics,
            })

        return results
    except Exception as e:
        logger.error("Detection run failed: %s", e)
        return []
