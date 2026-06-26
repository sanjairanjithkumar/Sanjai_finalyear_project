"""
Active defense service — block, unblock, throttle API keys.
Also handles policy-based auto-defense.
"""

import logging
from sqlalchemy.orm import Session

from data import repositories as repo
from data.models import KeyStatus, ActionType
from data.schemas import ActionResponse
from core.config import settings

logger = logging.getLogger(__name__)


def block_key(db: Session, api_key: str, performed_by: str = "admin") -> ActionResponse:
    """Manually block an API key."""
    try:
        key_obj = repo.get_key(db, api_key)
        if key_obj is None:
            return ActionResponse(success=False, message="API key not found", api_key=api_key, action="BLOCK")

        repo.update_key_status(db, api_key, KeyStatus.BLOCKED)
        repo.add_defense_action(
            db, api_key=api_key, action=ActionType.BLOCK,
            reason=f"Manually blocked by {performed_by}",
            performed_by=performed_by,
        )
        repo.add_audit_log(db, event="KEY_BLOCKED", details=f"API key {api_key} blocked by {performed_by}", severity="WARN")
        logger.info("Key %s blocked by %s", api_key, performed_by)
        return ActionResponse(success=True, message=f"API key {api_key} has been blocked", api_key=api_key, action="BLOCK")
    except Exception as e:
        logger.error("Failed to block key %s: %s", api_key, e)
        return ActionResponse(success=False, message=str(e), api_key=api_key, action="BLOCK")


def unblock_key(db: Session, api_key: str, performed_by: str = "admin") -> ActionResponse:
    """Unblock an API key — sets it back to ACTIVE."""
    try:
        key_obj = repo.get_key(db, api_key)
        if key_obj is None:
            return ActionResponse(success=False, message="API key not found", api_key=api_key, action="UNBLOCK")

        repo.update_key_status(db, api_key, KeyStatus.ACTIVE)
        repo.add_defense_action(
            db, api_key=api_key, action=ActionType.UNBLOCK,
            reason=f"Unblocked by {performed_by}",
            performed_by=performed_by,
        )
        repo.add_audit_log(db, event="KEY_UNBLOCKED", details=f"API key {api_key} unblocked by {performed_by}", severity="INFO")
        logger.info("Key %s unblocked by %s", api_key, performed_by)
        return ActionResponse(success=True, message=f"API key {api_key} has been unblocked", api_key=api_key, action="UNBLOCK")
    except Exception as e:
        logger.error("Failed to unblock key %s: %s", api_key, e)
        return ActionResponse(success=False, message=str(e), api_key=api_key, action="UNBLOCK")


def throttle_key(db: Session, api_key: str, performed_by: str = "admin") -> ActionResponse:
    """Throttle an API key."""
    try:
        key_obj = repo.get_key(db, api_key)
        if key_obj is None:
            return ActionResponse(success=False, message="API key not found", api_key=api_key, action="THROTTLE")

        repo.update_key_status(db, api_key, KeyStatus.THROTTLED)
        repo.add_defense_action(
            db, api_key=api_key, action=ActionType.THROTTLE,
            reason=f"Throttled by {performed_by}",
            performed_by=performed_by,
        )
        repo.add_audit_log(db, event="KEY_THROTTLED", details=f"API key {api_key} throttled by {performed_by}", severity="WARN")
        logger.info("Key %s throttled by %s", api_key, performed_by)
        return ActionResponse(success=True, message=f"API key {api_key} has been throttled", api_key=api_key, action="THROTTLE")
    except Exception as e:
        logger.error("Failed to throttle key %s: %s", api_key, e)
        return ActionResponse(success=False, message=str(e), api_key=api_key, action="THROTTLE")


def apply_auto_defense(db: Session) -> int:
    """
    Apply policy-based auto-defense:
      - risk >= 80 → auto-block
      - risk >= 60 → auto-throttle
    Returns number of actions taken.
    """
    actions_taken = 0
    try:
        keys = repo.get_all_keys(db)
        for k in keys:
            if k.risk_score >= settings.BLOCK_THRESHOLD and k.status != KeyStatus.BLOCKED:
                repo.update_key_status(db, k.key, KeyStatus.BLOCKED)
                repo.add_defense_action(
                    db, api_key=k.key, action=ActionType.AUTO_BLOCK,
                    reason=f"Auto-blocked: risk score {k.risk_score} >= {settings.BLOCK_THRESHOLD}",
                    performed_by="policy_engine",
                )
                repo.add_audit_log(
                    db, event="AUTO_BLOCK",
                    details=f"API key {k.key} auto-blocked (risk={k.risk_score})",
                    severity="CRITICAL",
                )
                actions_taken += 1
                logger.warning("Auto-blocked key %s (risk=%.1f)", k.key, k.risk_score)

            elif k.risk_score >= settings.THROTTLE_THRESHOLD and k.status == KeyStatus.ACTIVE:
                repo.update_key_status(db, k.key, KeyStatus.THROTTLED)
                repo.add_defense_action(
                    db, api_key=k.key, action=ActionType.AUTO_THROTTLE,
                    reason=f"Auto-throttled: risk score {k.risk_score} >= {settings.THROTTLE_THRESHOLD}",
                    performed_by="policy_engine",
                )
                repo.add_audit_log(
                    db, event="AUTO_THROTTLE",
                    details=f"API key {k.key} auto-throttled (risk={k.risk_score})",
                    severity="WARN",
                )
                actions_taken += 1
                logger.warning("Auto-throttled key %s (risk=%.1f)", k.key, k.risk_score)

        return actions_taken
    except Exception as e:
        logger.error("Auto-defense failed: %s", e)
        return actions_taken
