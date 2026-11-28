# MarketSphere — Multi-Vendor Commerce, Inventory & Order Platform

Project 04 deliverable: a working multi-vendor marketplace with a typed Next.js frontend, a Node/Express commerce API, a Python/FastAPI pricing & recommendation service, PostgreSQL, Redis, Docker, CI/CD, tests, docs, and an incident runbook.

## Prerequisites
- Node.js >= 20, pnpm >= 9
- Python 3.11–3.13 (3.12 recommended; 3.14 not yet supported by pinned deps)
- Docker + Docker Compose
- (optional) Razorpay test keys for real sandbox payments

## Quick start (local)

> **Docker Desktop broken on your machine?** Use the cloud-DB path below — no Docker, no install.

### Option A — Cloud Postgres (no Docker, recommended)
1. Create a free DB at https://neon.tech (or Supabase/Railway).
2. Copy the connection string into `apps/api/.env` as `DATABASE_URL=...`
3. Run:
```powershell
pnpm install
cd apps/api
npx prisma migrate deploy
npx prisma db seed
pnpm dev
```
4. Two more terminals: `cd apps/pricing && python -m uvicorn app.main:app --port 8000` and `cd apps/web && pnpm dev`.

### Option B — Docker (only if Docker Desktop works)
```bash
# 1. env
cp .env.example .env
cp .env.example apps/api/.env
# edit secrets as needed

# 2. infra
docker compose up -d   # postgres :5432, redis :6379

# 3. api
cd apps/api
pnpm install
npx prisma migrate dev
npx prisma db seed
pnpm dev              # http://localhost:4000

# 4. pricing service (new terminal)
cd apps/pricing
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000

# 5. web (new terminal)
cd apps/web
pnpm install
pnpm dev              # http://localhost:3000
```

## Demo accounts (after seed)
- Admin: admin@marketsphere.local / Admin@123
- Seller: seller@marketsphere.local / Seller@123
- Customer: customer@marketsphere.local / Customer@123

## Tests
```bash
cd apps/api && pnpm test          # vitest (auth + oversell)
cd apps/pricing && pytest -q      # pricing/normalization/recommendations
cd apps/web && pnpm typecheck
```

## Architecture
See `docs/architecture.md` and `docs/er-diagram.md`.

## Deployment
See `docker-compose.prod.yml` and `.github/workflows/deploy.yml`. Set real secrets in `.env`, run behind Nginx/Caddy with HTTPS, private DB, backups, monitoring.

## Incident runbook
See `docs/incidents/`.

## Troubleshooting

### `P1001: Can't reach database server at localhost:5432`
Docker Desktop on this machine may be broken (engine returns 500). Try in order:
1. Restart Docker Desktop fully: quit from tray, then reopen `"%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"`. Wait 2 min.
2. If still broken, reset: Docker Desktop → Settings → Troubleshoot → "Reset to factory defaults" (or reinstall Docker Desktop).
3. Check port 5432 is free: `netstat -ano | findstr :5432`. Stop any old Postgres container: `docker stop <name>`.
4. **No Docker needed (fastest):** use a free cloud Postgres:
   - Create a DB at https://neon.tech (or Supabase/Railway) — free tier.
   - Copy the connection string into `apps/api/.env` as `DATABASE_URL=postgresql://...`
   - Run `cd apps/api && npx prisma migrate deploy && npx prisma db seed`
   - Then `pnpm dev`. API and web run without Docker; Redis/worker are optional.
5. Automated: `pnpm setup` (Windows) starts Docker, waits for health, then migrates+seeds. If Docker is down it prints these instructions.

### `ENOSPC: no space left on device`
- Free disk space (need ~2GB). Clean pip/pnpm caches: `python -m pip cache purge`, `pnpm store prune`, `docker image prune -f`.

### Pricing `pip install` fails on Python 3.14
- Use Python 3.12 (recommended). 3.14 works with the updated requirements (pydantic 2.12.5, no Rust build).

## Known limitations
- Payments default to `mock` provider; set `PAYMENT_PROVIDER=razorpay` and keys for real sandbox.
- Object storage falls back to local disk when S3 is not configured.
- Email logs to console in dev (Mailhog optional).
- Money stored as integer paise (Int); production should use BigInt/Decimal for very large volumes.