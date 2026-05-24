# IndiaSmartTrade

Real-time forex trading **simulation** web app. Users see live forex / index / commodity / crypto prices and place BUY / SELL trades with leverage, but **trades are simulated internally** against the live price feed — there is no broker integration. The platform manages all balances, P&L, deposits, and withdrawals as internal state.

> Status: scaffolding (Agent 1). Architecture, contracts, and runnable skeletons only — no feature code yet.

---

## Repo layout

```
frontend-user/     Next.js 14 — user trading app (Quotes, Positions, History, Profile, More)
frontend-admin/    Next.js 14 — admin dashboard (users, deposits, withdrawals, trades, bank accounts, tickets, audit logs)
backend/           NestJS + Prisma + Socket.IO — REST API + WebSocket gateway
shared/            TypeScript types/DTOs/WS event names — referenced by all three apps via tsconfig path alias
docs/              Architecture, API contracts, WebSocket events, DB schema, auth, env, deployment, coding standards
nginx/             Production reverse-proxy config template
docker-compose.yml Local dev — Postgres 16 + Redis 7
```

There is **no root package.json** and **no monorepo tooling**. Each of `frontend-user`, `frontend-admin`, `backend` has its own `package.json` and `node_modules`. Shared TypeScript is consumed via path alias.

---

## Tech stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Zustand, React Query, Socket.IO client, Framer Motion
- **Backend:** NestJS, TypeScript, Prisma ORM, PostgreSQL, Redis, Socket.IO, JWT (access + refresh)
- **Infra:** Docker Compose (dev), Nginx + PM2 (prod), Cloudinary (uploads)

---

## Getting started

### 1. Bring up Postgres + Redis

```bash
docker compose up -d
```

This starts `indiasmarttrade-postgres` (host port 5433 → container 5432) and `indiasmarttrade-redis` (host port 6380 → container 6379) with default dev credentials from `docker-compose.yml`. Non-default ports avoid colliding with other local Postgres/Redis instances.

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

The API runs on `http://localhost:4000`. Swagger docs at `http://localhost:4000/docs`.

### 3. Frontend (user app)

```bash
cd frontend-user
cp .env.example .env.local
npm install
npm run dev
```

Runs on `http://localhost:3000`.

### 4. Frontend (admin app)

```bash
cd frontend-admin
cp .env.example .env.local
npm install
npm run dev -- -p 3001
```

Runs on `http://localhost:3001`.

---

## Documentation

| Doc                                          | What it covers                                          |
| -------------------------------------------- | ------------------------------------------------------- |
| [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | Component diagram, data flows, deployment topology      |
| [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md)             | REST endpoint table per module                          |
| [docs/WEBSOCKET_EVENTS.md](docs/WEBSOCKET_EVENTS.md)       | Event names, directions, payload shapes                 |
| [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)         | Prisma schema, relations, indexes, soft-deletes         |
| [docs/AUTH_STRATEGY.md](docs/AUTH_STRATEGY.md)             | JWT + refresh + RBAC + sessions                         |
| [docs/ENV_STRATEGY.md](docs/ENV_STRATEGY.md)               | Env file naming + which app owns what                   |
| [docs/CODING_STANDARDS.md](docs/CODING_STANDARDS.md)       | Conventions, error handling, validation, file naming    |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)                   | Local Docker + production Nginx/PM2                     |
| [docs/AWS_DEPLOYMENT.md](docs/AWS_DEPLOYMENT.md)           | Step-by-step AWS deploy on a single EC2 (Docker Compose, Route 53, certbot HTTPS) |

---

## Production deployment

> **Deploying to AWS?** Follow the step-by-step guide in [`docs/AWS_DEPLOYMENT.md`](docs/AWS_DEPLOYMENT.md) — it covers EC2, Route 53 DNS, the database install, secrets, HTTPS via certbot, and operational basics.

### Option A — Docker Compose (single host)

```bash
cp .env.prod.example .env.prod        # fill in real secrets
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm api-migrate
```

The `nginx` service is the only port exposed (`HTTP_PORT`, default 80) and routes:
- `/`        → user app (Next.js standalone)
- `/admin`   → admin app
- `/api/*`   → backend (REST + Socket.IO)

Terminate TLS in front of nginx (Cloudflare, ALB, certbot) — the included config is HTTP only.

### Option B — PM2 on a VM

Use `ecosystem.config.js` with PM2 + a managed Postgres/Redis. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

### Real-time forex feed

Set `MARKET_PROVIDER=twelvedata` and `MARKET_API_KEY=...` in `.env.prod` to connect to the [Twelve Data](https://twelvedata.com/) WebSocket for live forex / commodities / crypto. The free tier supports forex pairs over WebSocket. Without an API key the backend falls back to the deterministic mock simulator (12 symbols), which is also what runs in dev.

### Health endpoints

- `GET /health` — liveness (process up)
- `GET /health/ready` — readiness (DB + Redis reachable)

These are excluded from request logs and used by both the Docker `HEALTHCHECK` and any orchestrator (k8s readiness/liveness probes, ALB target groups).

### Security baseline (already applied)

- `helmet` headers (HSTS, X-Frame-Options, X-Content-Type-Options, …)
- gzip compression on all REST responses (WebSocket bypassed)
- `trust proxy = 1` so `req.ip` reflects the real client behind nginx
- Strict env validation at boot — refuses to start with placeholder JWT secrets in production
- Rate limiting on auth endpoints (5/min login, 3/min signup, 30/min refresh)
- Pino structured JSON logs in prod, pretty in dev
- Refresh-token rotation with reuse-detection (revoke all sessions on hash mismatch)
- All wallet writes inside Serializable Postgres transactions
- Argon-grade bcrypt cost 12 for passwords + refresh tokens

### Still recommended before production

- Wire Sentry SDK for error reporting
- Add Prometheus metrics on `/metrics`
- Enable Postgres logical backups (`pg_dump` cron) or use a managed DB with PITR
- Add a dedicated upload bucket — set the Cloudinary env vars and the upload module switches automatically
