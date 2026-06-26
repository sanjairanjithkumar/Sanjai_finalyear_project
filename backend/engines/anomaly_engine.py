"""
ML-based anomaly detection engine using Isolation Forest.
Always sanitizes input — never crashes on bad data.
"""

import numpy as np
import logging
from typing import List, Dict, Any, Optional
from sklearn.ensemble import IsolationForest

from core.config import settings

logger = logging.getLogger(__name__)

# Global model cache
_model: Optional[IsolationForest] = None
_is_fitted: bool = False


def _sanitize_array(arr: np.ndarray) -> np.ndarray:
    """Replace NaN and Inf with 0."""
    arr = np.nan_to_num(arr, nan=0.0, posinf=0.0, neginf=0.0)
    return arr


def train_model(feature_matrix: np.ndarray) -> bool:
    """
    Train / retrain the Isolation Forest on the given feature matrix.
    Returns True on success, False on failure.
    """
    global _model, _is_fitted
    try:
        feature_matrix = _sanitize_array(feature_matrix)
        if feature_matrix.shape[0] < 5:
            logger.warning("Not enough samples (%d) to train anomaly model.", feature_matrix.shape[0])
            return False

        _model = IsolationForest(
            n_estimators=100,
            contamination=settings.ANOMALY_CONTAMINATION,
            random_state=42,
            n_jobs=-1,
        )
        _model.fit(feature_matrix)
        _is_fitted = True
        logger.info("Anomaly model trained on %d samples.", feature_matrix.shape[0])
        return True
    except Exception as e:
        logger.error("Anomaly model training failed: %s", e)
        _is_fitted = False
        return False


def predict(features: np.ndarray) -> List[float]:
    """
    Return anomaly scores for each row.  
    Score < 0 → more anomalous.  Normalized to 0-1 (1 = most anomalous).
    Falls back to 0.0 on any error.
    """
    global _model, _is_fitted
    try:
        if not _is_fitted or _model is None:
            return [0.0] * features.shape[0]

        features = _sanitize_array(features)
        raw_scores = _model.decision_function(features)  # lower = more anomalous
        raw_scores = _sanitize_array(raw_scores)

        # Normalize to 0-1 where 1 = most anomalous
        min_s = raw_scores.min()
        max_s = raw_scores.max()
        if max_s - min_s == 0:
            return [0.0] * len(raw_scores)

        normalized = 1.0 - (raw_scores - min_s) / (max_s - min_s)
        return [float(round(s, 4)) for s in normalized]
    except Exception as e:
        logger.error("Anomaly prediction failed: %s", e)
        return [0.0] * features.shape[0]


def predict_single(features: np.ndarray) -> float:
    """Return anomaly score for a single feature vector."""
    try:
        features = _sanitize_array(features.reshape(1, -1))
        scores = predict(features)
        return scores[0] if scores else 0.0
    except Exception as e:
        logger.error("Single anomaly prediction failed: %s", e)
        return 0.0


def is_fitted() -> bool:
    return _is_fitted
