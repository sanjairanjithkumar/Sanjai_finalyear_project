# Cloud-Based AI API Security & Cost Explosion Prevention Platform
## Final Year Project Report

**Date:** 19 February 2026  
**Status:** ✅ Fully Built & Verified  

---

## 1. Project Overview

This platform is a production-grade security monitoring system that uses **hybrid AI/ML + rule-based threat detection** to protect cloud-hosted APIs from abuse, unauthorized access, and cost explosions in real time.

### Problem Statement

Cloud-hosted AI APIs (GPT, Gemini, etc.) face three critical risks:
1. **API Abuse** — Brute-force attacks, credential stuffing, excessive requests
2. **Cost Explosions** — Malicious/accidental usage causing massive cloud bills
3. **Data Contamination** — Adversarial inputs poisoning AI model responses

Traditional monitoring tools react *after* damage is done. This platform provides **real-time, proactive defense** using machine learning anomaly detection combined with configurable policy rules.

### Key Features

| Feature | Description |
|---------|-------------|
| Hybrid Threat Detection | IsolationForest ML (40%) + Rule Engine (60%) scoring |
| Risk Scoring | Per-key 0-100 score with SAFE / SUSPICIOUS / THREAT classification |
| Explainable AI (XAI) | Human-readable factor breakdowns for every risk score |
| Cost Prediction | Linear regression forecasting with spike/trend alerts |
| Active Defense | Auto-throttle (risk ≥ 60), auto-block (risk ≥ 80) |
| Attack Simulation | Demo brute-force, cost-spike, and mixed attack modes |
| Audit Trail | Complete log of all events, actions, and system state changes |
| SOC Dashboard | Professional dark-themed real-time monitoring interface |

---

## 2. Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Backend Framework** | Python + FastAPI | 3.10+ / 0.115 |
| **Machine Learning** | scikit-learn (IsolationForest) | 1.5.0 |
| **Data Processing** | pandas + NumPy | 2.2.0 / 1.26.4 |
| **Database** | SQLAlchemy + SQLite | 2.0.35 |
| **Config Management** | pydantic-settings | 2.5.0 |
| **Frontend Framework** | React + TypeScript | 18.3 / 5.6 |
| **Build Tool** | Vite | 6.0 |
| **Styling** | Tailwind CSS | 3.4 |
| **Charts** | Recharts | 2.13 |
| **Icons** | Lucide React | 0.460 |
| **HTTP Client** | Axios | 1.7 |
| **Routing** | React Router DOM | 7.1 |
| **Server** | Uvicorn (ASGI) | 0.30 |

---

## 3. System Architecture

```
┌─────────────────────────┐      REST API       ┌───────────────────────────┐
│     React Frontend      │ ◄─────────────────► │     FastAPI Backend       │
│  (Vite + TypeScript)    │                      │     (Python 3.10+)       │
│  Port: 5173             │                      │     Port: 8000           │
│                         │                      │                          │
│  ┌─ Dashboard ────────┐ │                      │  ┌─ Engines ───────────┐ │
│  │  Summary Cards     │ │                      │  │  anomaly_engine.py  │ │
│  │  Risk Overview     │ │    /summary          │  │  (IsolationForest)  │ │
│  │  Recent Activity   │ │ ◄──────────────────► │  │                     │ │
│  └────────────────────┘ │                      │  │  rules_engine.py    │ │
│                         │                      │  │  (6 Configurable    │ │
│  ┌─ API Risks ────────┐ │    /results          │  │   Rules)            │ │
│  │  Full Key Table    │ │ ◄──────────────────► │  └─────────────────────┘ │
│  │  Explain Modal     │ │                      │                          │
│  └────────────────────┘ │    /explain/{key}     │  ┌─ Services ─────────┐ │
│                         │ ◄──────────────────► │  │  detection_service  │ │
│  ┌─ Cost Analytics ───┐ │                      │  │  cost_service       │ │
│  │  Predicted vs Real │ │    /cost_prediction   │  │  risk_service       │ │
│  │  Trend Alerts      │ │ ◄──────────────────► │  │  defense_service    │ │
│  └────────────────────┘ │                      │  │  simulation_service │ │
│                         │                      │  └─────────────────────┘ │
│  ┌─ Defense Center ───┐ │    /simulate_attack   │                          │
│  │  Attack Simulator  │ │ ──────────────────►  │  ┌─ Data Layer ───────┐ │
│  │  Auto-Defense View │ │                      │  │  SQLAlchemy ORM     │ │
│  └────────────────────┘ │    /action/{type}     │  │  - APIKey           │ │
│                         │ ──────────────────►  │  │  - UsageLog         │ │
│  ┌─ Logs ─────────────┐ │                      │  │  - DefenseAction    │ │
│  │  Audit + Usage     │ │    /logs              │  │  - AuditLog         │ │
│  └────────────────────┘ │ ◄──────────────────► │  └────────┬────────────┘ │
│                         │                      │           │              │
│  ┌─ System ───────────┐ │    /system_metrics    │           ▼              │
│  │  Health & Counters │ │ ◄──────────────────► │  ┌─ SQLite DB ────────┐ │
│  └────────────────────┘ │                      │  │  security_platform │ │
└─────────────────────────┘                      │  │  .db (180 KB)      │ │
                                                 │  └────────────────────┘ │
                                                 │                          │
                                                 │  ┌─ Scheduler ────────┐ │
                                                 │  │  Every 30s:        │ │
                                                 │  │  analyze → defend  │ │
                                                 │  └────────────────────┘ │
                                                 └───────────────────────────┘
```

### ML Pipeline (Data Flow)

```
Usage Logs (per API key)
       │
       ▼
Feature Extraction
  [RPM, error_rate, cost, total_requests, avg_response_time]
       │
       ├──► IsolationForest.fit(matrix)     → ML anomaly scores (0–1)
       │                                       Weight: 40%
       │
       └──► Rules Engine.evaluate(metrics)  → Rule score (0–100)
                                               Weight: 60%
                   │
                   ▼
         Hybrid Score = 0.6 × rule_score + 0.4 × (ml_score × 100)
                   │
                   ▼
         Classification:
           < 50  →  SAFE       (green)
           50–79 →  SUSPICIOUS (amber)
           ≥ 80  →  THREAT     (red)
                   │
                   ▼
         Auto-Defense Policies:
           Risk ≥ 60 → Auto-Throttle
           Risk ≥ 80 → Auto-Block
```

---

## 4. Module Breakdown

### 4.1 Backend (17 source files)

| Module | File | Lines | Purpose |
|--------|------|-------|---------|
| **Core** | `config.py` | 46 | Pydantic environment-based settings |
| | `scheduler.py` | 59 | Async background analysis loop |
| **Data** | `models.py` | 134 | SQLAlchemy ORM (4 tables + 3 enums) |
| | `schemas.py` | 175 | Pydantic response schemas (12 models) |
| | `repositories.py` | 161 | DB CRUD, aggregation queries |
| **Engines** | `anomaly_engine.py` | 78 | IsolationForest with NaN/Inf sanitization |
| | `rules_engine.py` | 141 | 6 threshold rules with score contributions |
| **Services** | `detection_service.py` | 90 | Hybrid ML+rules scoring pipeline |
| | `cost_service.py` | 114 | Linear regression cost prediction |
| | `risk_service.py` | 165 | Risk persistence + explainable AI |
| | `defense_service.py` | 175 | Block/unblock/throttle + auto-defense |
| | `simulation_service.py` | 163 | Attack data generation for demos |
| **Routers** | `monitoring.py` | 94 | 4 GET endpoints (read-only data) |
| | `defense.py` | 149 | 5 POST + 2 GET endpoints (actions) |
| | `system.py` | 75 | Health check + system metrics |
| **Entry** | `main.py` | 74 | App setup, CORS, lifespan, routing |

### 4.2 Frontend (13 source files)

| Module | File | Lines | Purpose |
|--------|------|-------|---------|
| **Entry** | `main.tsx` | 10 | React DOM render |
| | `App.tsx` | 30 | Router + 6 routes inside Layout |
| | `index.css` | 110 | Tailwind + SOC dark theme + animations |
| **Components** | `Sidebar.tsx` | 71 | Navigation with 6 links + status indicator |
| | `Layout.tsx` | 17 | Sidebar + outlet wrapper |
| **Pages** | `Dashboard.tsx` | 220 | Summary cards, top 5 keys, activity feed |
| | `ApiRisks.tsx` | 278 | Full key table, search, actions, XAI modal |
| | `CostAnalytics.tsx` | 216 | Cost cards, trend, Recharts area chart |
| | `DefenseCenter.tsx` | 243 | Attack simulation, key lists, timeline |
| | `Logs.tsx` | 197 | Tabbed audit/usage logs, severity filter |
| | `SystemDashboard.tsx` | 65 | Health, uptime, counters, DB size |
| **Services** | `api.ts` | 165 | Typed Axios calls for all 12 endpoints |

### 4.3 Documentation (3 files)

| File | Purpose |
|------|---------|
| `README.md` | Setup instructions, demo flow, API reference |
| `ARCHITECTURE.md` | System overview, module map, ML pipeline |
| `DEPLOYMENT.md` | Azure App Service + Static Web Apps guide |

---

## 5. API Endpoints (12 total)

| Method | Endpoint | Description | Response |
|--------|----------|-------------|----------|
| GET | `/` | Root check | App name + version |
| GET | `/health` | Health status | Status, env, version |
| GET | `/system_metrics` | System counters | Uptime, requests, blocks, DB size |
| GET | `/summary` | Dashboard summary | Key counts, costs, risk averages |
| GET | `/results` | All API keys | Full table with risk scores |
| GET | `/cost_prediction` | Cost forecast | Current, predicted, trend |
| GET | `/explain/{key}` | XAI breakdown | Per-factor score contributions |
| GET | `/defense_status` | Defense state | Active/throttled/blocked + policies |
| GET | `/logs` | Audit + usage logs | Full event history |
| POST | `/simulate_attack` | Simulate attack | Type: brute_force / cost_spike / mixed |
| POST | `/action/block/{key}` | Block API key | Confirmation |
| POST | `/action/unblock/{key}` | Unblock key | Confirmation |
| POST | `/action/throttle/{key}` | Throttle key | Confirmation |

---

## 6. Live Verification Results

> Verified on **19 Feb 2026** with both servers running locally.

### 6.1 Backend Server

| Check | Result |
|-------|--------|
| Server startup | ✅ Uvicorn running on `0.0.0.0:8000` |
| Database initialization | ✅ SQLite created, tables built |
| Demo data seeding | ✅ 8 API keys with ~928 usage logs |
| Background scheduler | ✅ Analysis cycle every 30 seconds |
| Uptime at test time | ✅ 4,553 seconds (~1h 15m) |
| Total defense actions | ✅ 2 blocks, 1 throttle |
| Database size | ✅ 180.0 KB |

### 6.2 `/summary` Endpoint (Live Data)

```json
{
    "total_keys": 8,
    "active_keys": 8,
    "throttled_keys": 0,
    "blocked_keys": 0,
    "total_requests": 928,
    "total_anomalies": 0,
    "total_cost": 2.32,
    "avg_risk_score": 22.7,
    "threat_count": 0,
    "suspicious_count": 0,
    "safe_count": 8
}
```

### 6.3 `/system_metrics` Endpoint (Live Data)

```json
{
    "status": "healthy",
    "environment": "local",
    "uptime_seconds": 4553.2,
    "total_requests_processed": 928,
    "total_attacks_detected": 0,
    "total_blocks": 2,
    "total_throttles": 1,
    "db_size_kb": 180.0,
    "last_analysis": "2026-02-19T06:27:05.817469"
}
```

### 6.4 Frontend Build

| Check | Result |
|-------|--------|
| TypeScript compilation (`tsc --noEmit`) | ✅ Exit code 0 — zero errors |
| Vite production build | ✅ Exit code 0 — 632 KB bundle |
| Dev server (`npm run dev`) | ✅ Running on `localhost:5173` |
| npm packages | ✅ 197 packages installed |

---

## 7. Database Schema

```
┌──────────────────┐     ┌────────────────────┐
│     api_keys     │     │     usage_logs     │
├──────────────────┤     ├────────────────────┤
│ key (PK)         │◄───┐│ id (PK)            │
│ owner            │    ││ api_key (FK)       │───►
│ status           │    ││ endpoint           │
│ risk_score       │    ││ status_code        │
│ classification   │    ││ response_time_ms   │
│ rpm              │    ││ cost               │
│ created_at       │    ││ is_anomaly         │
│ updated_at       │    ││ timestamp          │
└──────────────────┘    │└────────────────────┘
                        │
┌──────────────────┐    │┌────────────────────┐
│ defense_actions  │    ││    audit_logs       │
├──────────────────┤    │├────────────────────┤
│ id (PK)          │    ││ id (PK)            │
│ api_key (FK)     │───►││ event              │
│ action_type      │    ││ details            │
│ reason           │    ││ severity           │
│ risk_score_at    │    ││ timestamp          │
│ created_at       │    │└────────────────────┘
└──────────────────┘    │
```

**Enums:**
- `KeyStatus`: ACTIVE, THROTTLED, BLOCKED
- `Classification`: SAFE, SUSPICIOUS, THREAT
- `ActionType`: BLOCK, UNBLOCK, THROTTLE

---

## 8. Rule Engine Configuration

| Rule | Field | Operator | Threshold | Score Contribution |
|------|-------|----------|-----------|-------------------|
| High RPM | `rpm` | > | 100 | +25 |
| High Error Rate | `error_rate` | > | 0.30 (30%) | +20 |
| Cost Spike | `cost_accrued` | > | $20.00 | +20 |
| Burst Requests | `total_requests` | > | 5,000 | +15 |
| Slow Response | `avg_response_time` | > | 2,000 ms | +10 |
| Anomaly Flag | `anomaly_score` | > | 0.6 | +10 |

**Maximum possible rule score:** 100 (all 6 rules triggered)

---

## 9. Defense Policies

| Policy | Trigger Condition | Action |
|--------|------------------|--------|
| Auto-Throttle | `risk_score ≥ 60` | Rate-limit the API key |
| Auto-Block | `risk_score ≥ 80` | Fully block the API key |
| Cost Alert | `cost > $50/hour` | Flag for manual review |
| Manual Override | Admin action | Block/Unblock/Throttle via UI |

---

## 10. How to Run Locally

### Backend
```bash
cd backend
py -m pip install -r requirements.txt
py -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
- API Docs: http://localhost:8000/docs
- Health: http://localhost:8000/health

### Frontend
```bash
cd frontend
npm install
npm run dev
```
- Dashboard: http://localhost:5173

### Demo Walkthrough
1. Open Dashboard → View 8 seeded API keys with risk scores
2. Go to **Defense Center** → Click **"Mixed Attack"** button
3. Wait ~30 seconds → Scheduler re-analyzes all keys
4. Risk scores update → Auto-defense kicks in (throttle/block)
5. Go to **API Risks** → Click **info icon** → View XAI explanation
6. Go to **Cost Analytics** → Check actual vs predicted chart
7. Go to **Logs** → Review full audit trail

---

## 11. File Structure

```
d:\final year\
│
├── README.md                          # Setup & demo guide
├── ARCHITECTURE.md                    # System architecture doc
├── DEPLOYMENT.md                      # Azure deployment guide
├── PROJECT_REPORT.md                  # This report
│
├── backend/                           # Python FastAPI (17 source files)
│   ├── main.py                        # App entry point
│   ├── requirements.txt               # Python dependencies
│   ├── security_platform.db           # SQLite database (auto-created)
│   ├── core/
│   │   ├── config.py                  # Environment-based settings
│   │   └── scheduler.py               # Background analysis loop
│   ├── data/
│   │   ├── models.py                  # ORM models + enums
│   │   ├── schemas.py                 # Pydantic response schemas
│   │   └── repositories.py            # Database CRUD layer
│   ├── engines/
│   │   ├── anomaly_engine.py          # IsolationForest ML
│   │   └── rules_engine.py            # 6-rule threshold engine
│   ├── services/
│   │   ├── detection_service.py       # Hybrid scoring pipeline
│   │   ├── cost_service.py            # Cost prediction (LinReg)
│   │   ├── risk_service.py            # Risk persistence + XAI
│   │   ├── defense_service.py         # Block/throttle + auto-defense
│   │   └── simulation_service.py      # Attack data generation
│   └── routers/
│       ├── monitoring.py              # Read-only data endpoints
│       ├── defense.py                 # Action + simulation endpoints
│       └── system.py                  # Health + metrics endpoints
│
└── frontend/                          # React + TypeScript (13 source files)
    ├── package.json                   # npm dependencies
    ├── vite.config.ts                 # Vite + dev proxy config
    ├── tailwind.config.js             # SOC dark theme palette
    ├── index.html                     # HTML entry point
    ├── .env                           # API base URL
    └── src/
        ├── main.tsx                   # React DOM render
        ├── App.tsx                    # Router + 6 page routes
        ├── index.css                  # Global styles + animations
        ├── services/
        │   └── api.ts                 # Typed Axios API layer
        ├── components/
        │   ├── Sidebar.tsx            # Navigation sidebar
        │   └── Layout.tsx             # Sidebar + outlet layout
        └── pages/
            ├── Dashboard.tsx          # Main summary dashboard
            ├── ApiRisks.tsx           # API key risk table + XAI
            ├── CostAnalytics.tsx      # Cost chart + predictions
            ├── DefenseCenter.tsx      # Attack sim + defense mgmt
            ├── Logs.tsx               # Audit/usage log viewer
            └── SystemDashboard.tsx    # System health & metrics
```

---

## 12. Conclusion

The **Cloud-Based AI API Security & Cost Explosion Prevention Platform** is a fully functional, end-to-end system that demonstrates:

- **Hybrid AI/ML threat detection** combining IsolationForest anomaly detection with rule-based scoring
- **Real-time monitoring** via a professional SOC-style dark dashboard with auto-refresh
- **Proactive defense** through policy-driven auto-throttle and auto-block mechanisms
- **Explainable AI** providing human-readable factor breakdowns for every risk score
- **Cost protection** using linear regression to predict and alert on cost explosions
- **Full audit trail** for compliance and forensic analysis

The system is ready for **local demonstration**, **evaluation**, and can be deployed to **Microsoft Azure** using the provided deployment guide.
