# Azure Deployment Guide

## Prerequisites

- Azure account with active subscription
- Azure CLI installed (`az login`)
- Node.js 18+ and Python 3.10+ locally

---

## 1. Backend → Azure App Service

### Create App Service

```bash
# Create resource group
az group create --name rg-ai-security --location eastus

# Create App Service plan
az appservice plan create --name plan-ai-security --resource-group rg-ai-security --sku B1 --is-linux

# Create web app
az webapp create --resource-group rg-ai-security --plan plan-ai-security --name ai-security-api --runtime "PYTHON:3.10"
```

### Configure Environment

```bash
az webapp config appsettings set --resource-group rg-ai-security --name ai-security-api --settings \
  ENVIRONMENT=azure \
  DATABASE_URL=sqlite:///./security_platform.db \
  CORS_ORIGINS=https://your-frontend.azurestaticapps.net \
  SIMULATION_SEED_ON_START=true
```

### Deploy Backend

```bash
cd backend
az webapp up --name ai-security-api --resource-group rg-ai-security --runtime "PYTHON:3.10"
```

### Startup Command

Set in Azure Portal → App Service → Configuration → General Settings:
```
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

---

## 2. Frontend → Azure Static Web Apps

### Build Frontend

```bash
cd frontend
echo "VITE_API_BASE_URL=https://ai-security-api.azurewebsites.net" > .env.production
npm run build
```

### Deploy to Azure Static Web Apps

```bash
# Install SWA CLI
npm install -g @azure/static-web-apps-cli

# Deploy
swa deploy ./dist --app-name ai-security-dashboard
```

Or via Azure Portal:
1. Create Static Web App resource
2. Connect to GitHub repo (or manual deploy)
3. Set build output to `dist`
4. Set app location to `frontend`

### Static Web App Config

Create `frontend/staticwebapp.config.json`:
```json
{
  "navigationFallback": {
    "rewrite": "/index.html"
  }
}
```

---

## 3. Environment Variables Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `ENVIRONMENT` | `local` | `local` or `azure` |
| `DATABASE_URL` | `sqlite:///./security_platform.db` | SQLite connection string |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated allowed origins |
| `ANALYSIS_INTERVAL_SECONDS` | `30` | Background analysis frequency |
| `BLOCK_THRESHOLD` | `80` | Risk score for auto-block |
| `THROTTLE_THRESHOLD` | `60` | Risk score for auto-throttle |
| `COST_PER_REQUEST` | `0.002` | Cost per API call in dollars |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend URL for frontend |
