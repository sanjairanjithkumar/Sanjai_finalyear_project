"""
Cost prediction and analytics service.
Uses linear regression for trend projection.
"""

import numpy as np
import logging
from typing import List, Dict
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session

from data import repositories as repo
from data.schemas import CostDataPoint, CostPredictionResponse
from core.config import settings

logger = logging.getLogger(__name__)


def get_cost_prediction(db: Session) -> CostPredictionResponse:
    """
    Compute current costs and predict next-hour cost using linear regression.
    """
    try:
        logs = repo.get_usage_logs(db, limit=1000)
        if not logs:
            return CostPredictionResponse()

        # Group by 5-minute buckets
        now = datetime.now(timezone.utc)
        buckets: Dict[str, float] = {}
        for log in logs:
            ts = log.timestamp if log.timestamp else now
            bucket_key = ts.strftime("%Y-%m-%d %H:%M")
            # Round to 5-min
            minute = (ts.minute // 5) * 5
            bucket_key = ts.strftime(f"%Y-%m-%d %H:{minute:02d}")
            buckets[bucket_key] = buckets.get(bucket_key, 0.0) + log.cost

        sorted_keys = sorted(buckets.keys())
        data_points = []
        costs_series = []
        for bk in sorted_keys[-30:]:   # last 30 buckets
            data_points.append(CostDataPoint(
                timestamp=bk,
                actual_cost=round(buckets[bk], 4),
            ))
            costs_series.append(buckets[bk])

        current_total = repo.total_cost(db)

        # Linear regression prediction
        predicted_next = 0.0
        trend = "stable"
        spike_alert = False

        if len(costs_series) >= 3:
            x = np.arange(len(costs_series), dtype=np.float64)
            y = np.array(costs_series, dtype=np.float64)
            y = np.nan_to_num(y, nan=0.0, posinf=0.0, neginf=0.0)

            try:
                coeffs = np.polyfit(x, y, 1)
                slope = float(coeffs[0])
                intercept = float(coeffs[1])

                # Predict next 12 buckets (1 hour at 5-min intervals)
                future_x = np.arange(len(costs_series), len(costs_series) + 12)
                future_y = slope * future_x + intercept
                predicted_next = max(float(np.sum(future_y)), 0.0)
                predicted_next = round(predicted_next, 4)

                # Add predictions to data points
                for i, fx in enumerate(future_x):
                    pred_time = now + timedelta(minutes=(i + 1) * 5)
                    data_points.append(CostDataPoint(
                        timestamp=pred_time.strftime("%Y-%m-%d %H:%M"),
                        actual_cost=0.0,
                        predicted_cost=round(max(float(future_y[i]), 0.0), 4),
                    ))

                if slope > 0.5:
                    trend = "spiking"
                    spike_alert = True
                elif slope > 0.1:
                    trend = "rising"
                else:
                    trend = "stable"
            except Exception as e:
                logger.warning("Cost prediction regression failed: %s", e)

        return CostPredictionResponse(
            current_total_cost=round(current_total, 4),
            predicted_next_hour_cost=predicted_next,
            cost_trend=trend,
            spike_alert=spike_alert,
            data_points=data_points,
        )
    except Exception as e:
        logger.error("Cost prediction failed: %s", e)
        return CostPredictionResponse()
