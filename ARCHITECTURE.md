# Architecture Guide

## System Overview

```
┌────────────────────┐     HTTP/REST     ┌────────────────────┐
│   React Frontend   │ ◄──────────────► │  FastAPI Backend    │
│   (Vite + TS)      │                   │  (Python 3.10+)    │
│   Port: 5173       │                   │  Port: 8000        │
└────────────────────┘                   └─────────┬──────────┘
                                                   │
                                         ┌─────────▼──────────┐
                                         │   SQLite Database   │
                                         │   (Local File)      │
                                         └────────────────────┘
```

## Backend Architecture

### Data Flow

1. **Startup** → `init_db()` creates tables → `seed_initial_data()` populates demo keys/logs
2. **Scheduler** (every 30s) → `risk_service.compute_all_risks()` → `defense_service.apply_auto_defense()`
3. **Detection Pipeline**: Usage logs → Feature matrix → IsolationForest ML + Rules Engine → Hybrid score → Classification → DB update
4. **Defense Pipeline**: Risk score ≥ 60 → auto-throttle | Risk ≥ 80 → auto-block

### Module Descriptions

| Module | Purpose |
|--------|---------|
| `core/config.py` | Pydantic-based env config (thresholds, DB URL, CORS) |
| `core/scheduler.py` | Async background loop for periodic analysis |
| `data/models.py` | SQLAlchemy ORM: APIKey, UsageLog, DefenseAction, AuditLog |
| `data/schemas.py` | Pydantic response models for all endpoints |
| `data/repositories.py` | DB query layer — CRUD, aggregations, counting |
| `engines/anomaly_engine.py` | IsolationForest with NaN/Inf sanitization, train/predict |
| `engines/rules_engine.py` | 6 configurable rules with score contributions |
| `services/detection_service.py` | Hybrid detection: 60% rules + 40% ML scoring |
| `services/cost_service.py` | Linear regression cost prediction with 5-min buckets |
| `services/risk_service.py` | Risk persistence + explainable AI breakdowns |
| `services/defense_service.py` | Block/unblock/throttle + auto-defense policies |
| `services/simulation_service.py` | Attack data generation for demo |

### ML Pipeline

```
Usage Logs (per key)
       │
       ▼
Feature Extraction: [RPM, error_rate, cost, total_requests, avg_response_time]
       │
       ├──► IsolationForest.fit(matrix)     → ML anomaly scores (0-1)
       │
       └──► Rules Engine.evaluate(metrics)  → Rule score (0-100)
                   │
                   ▼
         Hybrid Score = 0.6 × rule_score + 0.4 × (ml_score × 100)
                   │
                   ▼
         Classification: <50=SAFE, 50-79=SUSPICIOUS, ≥80=THREAT
```

## Frontend Architecture

### Pages

| Page | Purpose | Refresh |
|------|---------|---------|
| Dashboard | Summary cards, alerts, top 5 keys, activity log | 15s |
| API Risks | Full table with actions (Block/Throttle/Explain) | 20s |
| Cost Analytics | Recharts area chart, prediction, trend | 30s |
| Defense Center | Simulation, key lists, policy rules, timeline | 15s |
| Logs | Audit logs (filterable) + usage logs | 20s |
| System | Health, uptime, counters, DB size | 15s |

### Data Flow

```
Page Component → useEffect → fetchXxx() → Axios → Backend API
                      │
                      └── setInterval (auto-refresh)
```

All API calls go through `services/api.ts` which uses a centralized Axios instance with base URL from `.env`.
