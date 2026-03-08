# Deployment Guide

## 1) Prerequisites

- Node.js 18+
- npm 9+
- PostgreSQL 16+
- Redis 7+
- Optional: Docker Desktop (for quick local infra)

## 2) Prepare env files

1. Copy root env template for reference:

```powershell
Copy-Item .env.example .env.local
```

2. Backend runtime env (required):

```powershell
Copy-Item backend/.env.example backend/.env
```

3. Update at least:

- `JWT_SECRET`
- `DATABASE_URL`
- `REDIS_URL`
- `PUBLIC_BASE_URL`
- Production should set `ENABLE_MOCK_RECHARGE=false`

## 3) Start infrastructure

Using Docker Compose from project root:

```powershell
docker compose up -d
```

This starts:

- PostgreSQL on `localhost:5432`
- Redis on `localhost:6379`

## 4) Install dependencies

```powershell
cd backend
npm install
cd ..\frontend
npm install
```

## 5) Initialize database

```powershell
cd backend
npm run migrate
npm run seed:mvp
```

## 6) Start backend

```powershell
cd backend
npm run dev
```

Health check:

```powershell
curl http://localhost:3000/health
```

## 7) Frontend deployment options

### Option A: HBuilderX (recommended for uni-app)

- Open `frontend` in HBuilderX
- Build and publish to target platform (H5 / WeChat mini program / App)

### Option B: CLI (H5)

```powershell
cd frontend
$env:UNI_APP_API_BASE_URL="http://your-backend-host:3000"
npm run build:h5
```

Deploy the generated H5 static assets to your web server/CDN.

## 8) Smoke test (backend)

After backend starts and DB is initialized:

```powershell
cd backend
npm run test:smoke
```

## 9) Rollback with Git tag

```powershell
git switch -c rollback/v0.1-mvp-pass-smoke tags/v0.1-mvp-pass-smoke
```

Use this branch to redeploy a known-good baseline.
