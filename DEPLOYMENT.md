# Deployment Guide

## 1) Prerequisites

- Node.js 18+
- npm 9+
- PostgreSQL 16+
- Redis 7+
- Optional: Docker Desktop

## 2) Prepare env files

1. Generate root reference env (contains frontend + backend keys):

```powershell
Copy-Item .env.example .env.local
```

2. Generate backend runtime env (required):

```powershell
Copy-Item backend/.env.example backend/.env
```

3. Update critical variables before production deploy:

- `JWT_SECRET`
- `DATABASE_URL`
- `REDIS_URL`
- `PUBLIC_BASE_URL`
- `CORS_ORIGIN`
- `ENABLE_MOCK_RECHARGE=false`

## 3) Start infrastructure

Use Docker Compose in project root:

```powershell
docker compose up -d
```

This starts PostgreSQL (`5432`) and Redis (`6379`).

## 4) Install dependencies

```powershell
cd backend
npm install
cd ..\frontend
npm install
```

## 5) Initialize database

### Option A: MVP baseline seed

```powershell
cd backend
npm run migrate
npm run seed:mvp
```

### Option B: import excel-converted full materials

```powershell
cd backend
npm run migrate
node scripts/run-sql.js seeds/20260309_seed_materials_from_excel.sql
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

## 7) Run smoke test (recommended before tagging/deploying)

```powershell
cd backend
npm run test:smoke
```

## 8) Build/deploy frontend

### Option A: HBuilderX (recommended)

- Open `frontend` in HBuilderX
- Build to target platform (H5 / WeChat mini-program / App)

### Option B: CLI (H5)

```powershell
cd frontend
$env:UNI_APP_API_BASE_URL="http://your-backend-host:3000"
npm run build:h5
```

Deploy generated H5 static assets to your web server/CDN.

## 9) Release tag and rollback

Create tag:

```powershell
git tag v0.1-mvp-pass-smoke
```

Push commit and tag:

```powershell
git push origin <branch>
git push origin v0.1-mvp-pass-smoke
```

Rollback by tag:

```powershell
git switch -c rollback/v0.1-mvp-pass-smoke tags/v0.1-mvp-pass-smoke
```
