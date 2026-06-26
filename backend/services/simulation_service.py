"""
Attack simulation service — generates realistic API usage data for demo.
Includes normal traffic, brute-force, cost-spike, and mixed attack patterns.
"""

import random
import string
import logging
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session

from data import repositories as repo
from data.models import KeyStatus
from core.config import settings

logger = logging.getLogger(__name__)

# Demo API key names
DEMO_OWNERS = [
    ("partner_analytics", "analytics-prod"),
    ("mobile_app_v2", "mobile-ios"),
    ("internal_dashboard", "dashboard"),
    ("external_vendor", "vendor-api"),
    ("ml_pipeline", "ml-training"),
    ("customer_portal", "portal-web"),
    ("iot_gateway", "iot-edge"),
    ("billing_service", "billing"),
]


def _random_key(prefix: str = "sk") -> str:
    return f"{prefix}-{''.join(random.choices(string.ascii_lowercase + string.digits, k=24))}"


def seed_initial_data(db: Session) -> int:
    """Seed the database with demo API keys and baseline usage logs."""
    try:
        existing = repo.get_all_keys(db)
        if len(existing) >= 6:
            logger.info("Database already has %d keys — skipping seed.", len(existing))
            return 0

        now = datetime.now(timezone.utc)
        created = 0

        for owner, prefix in DEMO_OWNERS:
            key = _random_key(prefix)
            repo.upsert_key(db, key=key, owner=owner, status=KeyStatus.ACTIVE)

            # Generate normal baseline traffic (last 30 minutes)
            num_logs = random.randint(50, 200)
            for i in range(num_logs):
                ts = now - timedelta(minutes=random.uniform(1, 30))
                repo.add_usage_log(
                    db,
                    api_key=key,
                    endpoint=random.choice(["/api/v1/chat", "/api/v1/complete", "/api/v1/embed", "/api/v1/analyze"]),
                    status_code=random.choices([200, 201, 400, 429, 500], weights=[70, 10, 10, 5, 5])[0],
                    response_time_ms=random.gauss(150, 50),
                    cost=settings.COST_PER_REQUEST * random.uniform(0.5, 2.0),
                    timestamp=ts,
                )
            created += 1

        repo.add_audit_log(db, event="SYSTEM_SEED", details=f"Seeded {created} demo API keys with baseline traffic", severity="INFO")
        logger.info("Seeded %d demo API keys.", created)
        return created
    except Exception as e:
        logger.error("Seed failed: %s", e)
        return 0


def simulate_brute_force(db: Session) -> dict:
    """Simulate a brute-force attack — high RPM, many errors."""
    try:
        keys = repo.get_all_keys(db)
        if not keys:
            return {"error": "No API keys available"}

        target = random.choice(keys)
        now = datetime.now(timezone.utc)
        num_requests = random.randint(300, 600)

        for i in range(num_requests):
            ts = now - timedelta(seconds=random.uniform(0, 60))
            repo.add_usage_log(
                db,
                api_key=target.key,
                endpoint="/api/v1/chat",
                status_code=random.choices([200, 401, 403, 429], weights=[10, 30, 30, 30])[0],
                response_time_ms=random.gauss(50, 20),
                cost=settings.COST_PER_REQUEST,
                timestamp=ts,
                is_anomaly=True,
            )

        # Update RPM estimate
        repo.upsert_key(db, key=target.key, rpm=float(num_requests))

        repo.add_audit_log(
            db, event="ATTACK_SIMULATED",
            details=f"Brute-force attack simulated on {target.key} ({num_requests} requests)",
            severity="CRITICAL",
        )
        return {"type": "brute_force", "target": target.key, "requests": num_requests}
    except Exception as e:
        logger.error("Brute-force simulation failed: %s", e)
        return {"error": str(e)}


def simulate_cost_spike(db: Session) -> dict:
    """Simulate a cost explosion — expensive requests."""
    try:
        keys = repo.get_all_keys(db)
        if not keys:
            return {"error": "No API keys available"}

        target = random.choice(keys)
        now = datetime.now(timezone.utc)
        num_requests = random.randint(100, 200)
        total_cost = 0.0

        for i in range(num_requests):
            cost = settings.COST_PER_REQUEST * random.uniform(10, 50)   # 10-50x normal cost
            total_cost += cost
            ts = now - timedelta(seconds=random.uniform(0, 120))
            repo.add_usage_log(
                db,
                api_key=target.key,
                endpoint=random.choice(["/api/v1/complete", "/api/v1/analyze"]),
                status_code=200,
                response_time_ms=random.gauss(2000, 500),
                cost=cost,
                timestamp=ts,
                is_anomaly=True,
            )

        repo.add_audit_log(
            db, event="ATTACK_SIMULATED",
            details=f"Cost spike simulated on {target.key} (${total_cost:.2f} in {num_requests} requests)",
            severity="CRITICAL",
        )
        return {"type": "cost_spike", "target": target.key, "cost": round(total_cost, 2), "requests": num_requests}
    except Exception as e:
        logger.error("Cost spike simulation failed: %s", e)
        return {"error": str(e)}


def simulate_mixed_attack(db: Session) -> dict:
    """Run both brute-force and cost-spike attacks on different keys."""
    try:
        r1 = simulate_brute_force(db)
        r2 = simulate_cost_spike(db)
        repo.add_audit_log(
            db, event="MIXED_ATTACK_SIMULATED",
            details=f"Mixed attack: brute-force on {r1.get('target', '?')}, cost spike on {r2.get('target', '?')}",
            severity="CRITICAL",
        )
        return {"type": "mixed", "brute_force": r1, "cost_spike": r2}
    except Exception as e:
        logger.error("Mixed attack simulation failed: %s", e)
        return {"error": str(e)}
