# System Architecture

## Goals

IndiaSmartTrade is a **simulated forex trading platform**: live market data, internal execution. The system must:

1. Stream live quotes to users in real time with low latency.
2. Open / close internal trade positions and recalculate live P&L on every tick.
3. Manage a closed-loop wallet system (deposits gated by admin approval, withdrawals gated by admin approval).
4. Expose a separate admin panel for moderation, audit, and force actions.

## High-level component diagram

```
                  ┌────────────────────┐
                  │   External Forex   │
                  │       APIs         │
                  └──────────┬─────────┘
                             │ REST / WS poll
                             ▼
                  ┌────────────────────┐
                  │  Market Engine     │  (NestJS module: market-data)
                  │  - normalize       │
                  │  - cache to Redis  │
                  └────┬───────────────┘
                       │ pub/sub
            ┌──────────▼────────────┐
            │      Redis            │  (quote cache + pub/sub channel)
            └──────────┬────────────┘
                       │ subscribe
                       ▼
        ┌──────────────────────────────────┐
        │  NestJS API + WebSocket Gateway  │
        │  - REST: /auth /trade /wallet …  │
        │  - WS:   quote:tick, pnl_update  │
        └─────┬───────────────────┬────────┘
              │ Prisma            │ Socket.IO
              ▼                   ▼
        ┌──────────┐      ┌──────────────────────────┐
        │ Postgres │      │  frontend-user (Next.js) │
        └──────────┘      │  frontend-admin (Next.js)│
                          └──────────────────────────┘
```

## Services

### Market Engine (inside backend)

- Polls / subscribes to upstream forex provider (concrete provider chosen in Agent 5).
- Normalizes symbol naming across categories (currency, indices, commodity, crypto).
- Writes the latest tick to Redis (`quote:{symbol}` keys with TTL).
- Publishes ticks on a Redis pub/sub channel `market.ticks`.
- Persists OHLC summaries periodically to the `live_quotes` table for chart rendering.

### Trade Simulation Engine (inside backend)

- Subscribed to the `market.ticks` channel.
- For every open position whose symbol matches the tick:
  - Recomputes unrealized P&L using the position's entry price, leverage, side, and lot size.
  - Pushes a `position:pnl_update` event over WebSocket to the owning user only (room: `user:{userId}`).
  - If SL / TP is hit, closes the position atomically (Postgres transaction): debits / credits wallet, writes a `trade_history` row, marks the position `CLOSED`, emits `position:closed`.

### REST API (NestJS)

- All standard CRUD lives here: auth, users, wallet, deposits, withdrawals, positions, history, notifications, uploads, admin.
- Validation via `class-validator` DTOs.
- Authorization via `JwtAuthGuard` + `RolesGuard` composition.
- Rate limiting via `@nestjs/throttler` on auth and write endpoints.

### WebSocket Gateway

Single Socket.IO server attached to the same NestJS process:
- Auth on connection (JWT in `auth.token`).
- Each authenticated socket joins `user:{userId}` and the broadcast room `market`.
- Admin sockets additionally join `admin`.

## Data flow — placing a trade

```
Client                Backend                       Redis     DB
  │  POST /trade/open   │                            │         │
  │ ──────────────────► │                            │         │
  │                     │ 1. validate DTO            │         │
  │                     │ 2. read latest quote      │         │
  │                     │ ◄──────────────────────── │         │
  │                     │ 3. txn: debit margin,     │         │
  │                     │    insert position, write │         │
  │                     │    wallet_transactions    │         │
  │                     │ ────────────────────────────────────► │
  │                     │ 4. emit position:opened    │         │
  │ ◄───WS event──────  │                            │         │
  │  201 + position     │                            │         │
  │ ◄────────────────── │                            │         │
```

## Deployment topology

### Dev

```
docker compose up -d                # postgres + redis
cd backend && npm run start:dev     # nest, hot reload
cd frontend-user && npm run dev     # next dev :3000
cd frontend-admin && npm run dev -- -p 3001
```

### Prod

```
                   ┌──────────────┐
       ┌───────────▶ Nginx (443) ├───────────┐
       │           └──────┬───────┘           │
       │                  │                   │
       ▼                  ▼                   ▼
    PM2 :3000        PM2 :3001           PM2 :4000
   frontend-user   frontend-admin         backend
                                              │
                                              ▼
                              ┌──────────────────────────────┐
                              │ Postgres 16 (managed or VM)  │
                              │ Redis 7  (managed or VM)     │
                              │ Cloudinary (CDN — uploads)   │
                              └──────────────────────────────┘
```

PM2 runs each Node app under cluster mode (`exec_mode: cluster`, `instances: max` for backend, `instances: 1` for the two Next apps to avoid duplicate Next caches). Nginx terminates TLS and reverse-proxies as defined in `nginx/prod.conf`.

## Security boundaries

- All money values stored as Postgres `Decimal(18, 6)` — never `float`.
- Wallet writes happen only inside DB transactions kicked off by:
  - Admin-approved deposits
  - Admin-approved withdrawals (debit on approval, refund on rejection-after-debit)
  - Trade open (margin debit)
  - Trade close (P&L credit/debit)
  - Admin manual adjustments (logged to `admin_logs`)
- No client-side trade math is trusted. Server is source of truth for prices, P&L, margins.
- Admin endpoints require `RolesGuard(['ADMIN', 'SUPER_ADMIN'])`.
- Refresh tokens stored hashed in `sessions` table; access tokens are JWT, never persisted.
- File uploads go straight to Cloudinary via signed upload preset; backend stores only the resulting URL.

## What lives where

| Concern                  | Module / file                                         |
| ------------------------ | ----------------------------------------------------- |
| Symbol normalization     | `backend/src/modules/market-data/`                    |
| Live tick broadcast      | `backend/src/modules/market-data/market.gateway.ts`   |
| Position math            | `backend/src/modules/trading/`                        |
| P&L recompute on tick    | `backend/src/modules/positions/positions.engine.ts`   |
| Wallet ledger writes     | `backend/src/modules/wallet/`                         |
| Deposit verification UI  | `frontend-admin/src/app/(dashboard)/deposits/`        |
| Quotes UI                | `frontend-user/src/app/(main)/quotes/`                |
