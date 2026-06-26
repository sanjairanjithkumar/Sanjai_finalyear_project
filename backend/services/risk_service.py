"""
Risk scoring service with explainable AI.
Produces risk scores (0-100), classifications, and human-readable breakdowns.
"""

import logging
from typing import Dict, Optional
from sqlalchemy.orm import Session

from data import repositories as repo
from data.schemas import ExplainResponse, ScoreBreakdown
from services.detection_service import run_detection, build_feature_matrix
from engines import rules_engine, anomaly_engine

logger = logging.getLogger(__name__)


def compute_all_risks(db: Session) -> None:
    """
    Run detection and persist risk scores + classifications to the database.
    """
    try:
        results = run_detection(db)
        for r in results:
            repo.update_key_risk(
                db,
                key=r["key"],
                risk_score=r["risk_score"],
                classification=r["classification"],
                rpm=r["metrics"].get("rpm", 0),
                error_count=r["metrics"].get("error_count", 0),
                total_requests=r["metrics"].get("total_requests", 0),
                cost_accrued=r["metrics"].get("cost_accrued", 0),
            )
        logger.info("Risk scores updated for %d keys.", len(results))
    except Exception as e:
        logger.error("Risk computation failed: %s", e)


def explain_key(db: Session, api_key: str) -> Optional[ExplainResponse]:
    """
    Generate an explainable risk breakdown for a specific API key.
    """
    try:
        key_obj = repo.get_key(db, api_key)
        if key_obj is None:
            return None

        logs = repo.get_usage_logs_for_key(db, api_key, limit=500)
        total = len(logs)
        errors = sum(1 for l in logs if l.status_code >= 400) if logs else 0
        error_rate = errors / total if total > 0 else 0.0
        avg_rt = sum(l.response_time_ms for l in logs) / total if total > 0 else 0.0
        total_cost = sum(l.cost for l in logs) if logs else 0.0

        metrics = {
            "rpm": key_obj.rpm,
            "error_rate": error_rate,
            "cost_accrued": total_cost,
            "total_requests": total,
            "avg_response_time": avg_rt,
            "anomaly_score": 0.0,
        }

        # Get anomaly score if model is fitted
        if anomaly_engine.is_fitted():
            import numpy as np
            features = np.array([[
                float(key_obj.rpm),
                float(error_rate),
                float(total_cost),
                float(total),
                float(avg_rt),
            ]])
            ml_score = anomaly_engine.predict_single(features[0])
            metrics["anomaly_score"] = ml_score

        # Rules evaluation
        rule_result = rules_engine.evaluate(metrics)

        # Build breakdown
        breakdown = []
        for b in rule_result["breakdown"]:
            breakdown.append(ScoreBreakdown(
                factor=b["factor"],
                contribution=b["contribution"],
                detail=b["detail"],
            ))

        # Add ML contribution if significant
        if metrics["anomaly_score"] > 0.3:
            ml_contrib = round(metrics["anomaly_score"] * 40, 1)
            breakdown.append(ScoreBreakdown(
                factor="ml_anomaly",
                contribution=ml_contrib,
                detail=f'ML anomaly score: {metrics["anomaly_score"]:.2f} (contributes {ml_contrib} to risk)',
            ))

        # Human-readable reason
        risk = key_obj.risk_score
        classification = key_obj.classification.value if key_obj.classification else "SAFE"
        if risk >= 80:
            reason = f"CRITICAL: API key exhibits highly anomalous behavior — risk score {risk}/100. Immediate action recommended."
        elif risk >= 50:
            reason = f"WARNING: API key shows suspicious patterns — risk score {risk}/100. Monitoring closely."
        else:
            reason = f"API key behavior within normal parameters — risk score {risk}/100."

        if rule_result["breakdown"]:
            top_factor = rule_result["breakdown"][0]
            reason += f" Top concern: {top_factor['detail']}."

        return ExplainResponse(
            api_key=api_key,
            risk_score=risk,
            classification=classification,
            reason=reason,
            breakdown=breakdown,
        )
    except Exception as e:
        logger.error("Explain failed for %s: %s", api_key, e)
        return ExplainResponse(
            api_key=api_key,
            risk_score=0,
            classification="SAFE",
            reason="Unable to generate explanation due to an internal error.",
            breakdown=[],
        )
