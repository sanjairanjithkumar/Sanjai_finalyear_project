# Cloud-Based AI API Security & Cost Explosion Prevention Platform

A production-grade, enterprise-level security monitoring platform with hybrid ML + rule-based threat detection, real-time cost prediction, and active defense capabilities.

## Features

- **Real-time API Monitoring** — Track all API key usage, RPM, errors, costs
- **Hybrid Threat Detection** — IsolationForest ML + configurable rule engine
- **Risk Scoring (0-100)** — Per-key risk with SAFE / SUSPICIOUS / THREAT classification
- **Explainable AI** — Human-readable score breakdowns per factor
- **Cost Prediction** — Linear regression forecasting with spike alerts
- **Active Defense** — Block, Unblock, Throttle API keys manually or automatically
- **Auto-Defense Policies** — Risk ≥ 60 → auto-throttle, Risk ≥ 80 → auto-block
- **Attack Simulation** — Brute-force, cost-spike, and mixed attack demos
- **SOC Dashboard** — Professional dark-themed monitoring interface
- **Audit Trail** — Complete log of all actions and events

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.10+, FastAPI, SQLAlchemy, scikit-learn |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Recharts |
| Database | SQLite (local) |
| ML | IsolationForest anomaly detection + rule-based scoring |

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm 9+

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Backend will be available at `http://localhost:8000`. API docs at `http://localhost:8000/docs`.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will be available at `http://localhost:5173`.

## Demo Flow

1. **Start backend** — Seeds 8 demo API keys with baseline traffic automatically
2. **Start frontend** — Open `http://localhost:5173`
3. **View Dashboard** — See summary cards, risk overview, recent activity
4. **Simulate Attack** — Go to Defense Center → Click "Brute Force Attack" or "Mixed Attack"
5. **Watch Detection** — Risk scores update within 30 seconds (background scheduler)
6. **Auto-Defense** — High-risk keys get auto-throttled/blocked by policy engine
7. **Explain Risk** — Go to API Risks → Click the info icon on any key
8. **Cost Analytics** — View actual vs predicted cost chart
9. **Logs** — Review full audit trail of all events and actions

## Project Structure

```
backend/
├── main.py                  # FastAPI app entry point
├── core/
│   ├── config.py            # Environment-based settings
│   └── scheduler.py         # Background analysis scheduler
├── data/
│   ├── models.py            # SQLAlchemy ORM models
│   ├── schemas.py           # Pydantic schemas
│   └── repositories.py      # Database operations
├── engines/
│   ├── anomaly_engine.py    # ML anomaly detection
│   └── rules_engine.py      # Rule-based scoring
├── routers/
│   ├── monitoring.py        # Read-only data endpoints
│   ├── defense.py           # Actions & simulation
│   └── system.py            # Health & metrics
├── services/
│   ├── detection_service.py # Hybrid detection
│   ├── cost_service.py      # Cost prediction
│   ├── risk_service.py      # Risk scoring + XAI
│   ├── defense_service.py   # Block/throttle logic
│   └── simulation_service.py# Attack simulation
└── requirements.txt

frontend/
├── src/
│   ├── services/api.ts      # Central API service
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   └── Layout.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── ApiRisks.tsx
│   │   ├── CostAnalytics.tsx
│   │   ├── DefenseCenter.tsx
│   │   ├── Logs.tsx
│   │   └── SystemDashboard.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/system_metrics` | System counters & uptime |
| GET | `/summary` | Dashboard summary data |
| GET | `/results` | All API key risk results |
| GET | `/cost_prediction` | Cost forecast & trend |
| GET | `/explain/{api_key}` | XAI risk breakdown |
| GET | `/defense_status` | Defense state & policies |
| GET | `/logs` | Audit & usage logs |
| POST | `/simulate_attack` | Trigger attack simulation |
| POST | `/action/block/{key}` | Block an API key |
| POST | `/action/unblock/{key}` | Unblock an API key |
| POST | `/action/throttle/{key}` | Throttle an API key |
