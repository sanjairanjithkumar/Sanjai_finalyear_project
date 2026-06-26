"""
FastAPI application — entry point.
"""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.config import settings
from core.scheduler import start_scheduler, stop_scheduler
from data.models import init_db, SessionLocal
from routers import monitoring, defense, system
from services import simulation_service

# ── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


# ── Lifespan ─────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle."""
    logger.info("Starting %s v%s (%s)", settings.APP_NAME, settings.APP_VERSION, settings.ENVIRONMENT)
    init_db()

    # Seed demo data on first run
    if settings.SIMULATION_SEED_ON_START:
        db = SessionLocal()
        try:
            simulation_service.seed_initial_data(db)
        finally:
            db.close()

    start_scheduler()
    yield
    stop_scheduler()
    logger.info("Shutdown complete.")


# ── App ──────────────────────────────────────────────────────────────────────

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Cloud-Based AI API Security & Cost Explosion Prevention Platform",
    lifespan=lifespan,
)

# ── CORS ─────────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(monitoring.router)
app.include_router(defense.router)
app.include_router(system.router)


@app.get("/")
def root():
    return {"message": f"{settings.APP_NAME} v{settings.APP_VERSION} is running."}
