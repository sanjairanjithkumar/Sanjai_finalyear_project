"""
Background scheduler — runs periodic analysis and auto-defense.
"""

import asyncio
import logging
import threading
from data.models import SessionLocal
from services import risk_service, defense_service
from core.config import settings

logger = logging.getLogger(__name__)

_scheduler_task = None
_running = False


def _run_analysis_cycle():
    """Single analysis cycle: compute risks → apply auto-defense."""
    db = SessionLocal()
    try:
        risk_service.compute_all_risks(db)
        actions = defense_service.apply_auto_defense(db)
        logger.info("Analysis cycle complete. Auto-defense actions: %d", actions)
    except Exception as e:
        logger.error("Analysis cycle failed: %s", e)
    finally:
        db.close()


async def _scheduler_loop():
    """Async loop that runs analysis at configured intervals."""
    global _running
    _running = True
    logger.info("Scheduler started (interval=%ds)", settings.ANALYSIS_INTERVAL_SECONDS)
    while _running:
        try:
            await asyncio.get_event_loop().run_in_executor(None, _run_analysis_cycle)
        except Exception as e:
            logger.error("Scheduler iteration error: %s", e)
        await asyncio.sleep(settings.ANALYSIS_INTERVAL_SECONDS)


def start_scheduler():
    """Start the background scheduler as an asyncio task."""
    global _scheduler_task
    loop = asyncio.get_event_loop()
    _scheduler_task = loop.create_task(_scheduler_loop())
    logger.info("Background scheduler task created.")


def stop_scheduler():
    """Stop the background scheduler."""
    global _running, _scheduler_task
    _running = False
    if _scheduler_task:
        _scheduler_task.cancel()
    logger.info("Background scheduler stopped.")
