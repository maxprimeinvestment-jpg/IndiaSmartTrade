# IndiaSmartTrade — Production Readiness Checklist

Audit date: 2026-05-10
Legend: ✅ done & prod-ready · ⚠️ partial / has TODO · ❌ not started

---

## Backend (NestJS)

### Modules

- [x] ✅ **Auth** — login / signup / refresh / logout, JWT access + refresh, bcrypt cost 12, sessions table, refresh-token rotation with reuse-detection (revokes all sessions on hash mismatch), per-route throttling (5/min login, 3/min signup, 30/min refresh)
- [x] ✅ **Email OTP signup** — `POST /auth/signup/request-otp` validates input + sends 6-digit code via SMTP (or stdout in dev); `POST /auth/signup/verify-otp` creates the user. Pending account stored in Redis (10-min TTL, max 5 attempts).
- [x] ✅ **Forgot password** — `POST /auth/password/forgot` (email, always 200 to prevent enumeration) + `POST /auth/password/reset` (email + OTP + newPassword). Password change revokes every active session.
- [x] ✅ **Email service** — nodemailer SMTP with console fallback when `SMTP_HOST` is unset. Works with SES, Resend, Mailgun, Postmark, Gmail.
- [x] ✅ **Admin bootstrap** — `npm run create-admin -- --email ... --password ... --name ... [--role SUPER_ADMIN|ADMIN]` script (in `backend/scripts/create-admin.mjs`). Creates or promotes; bypasses email OTP for first-time setup.
- [x] ✅ **Users** — profile get/update, role/status checks, soft delete via `deletedAt`
- [x] ✅ **Wallet** — balance, free margin, used margin, atomic Decimal(18,6) math, ledger entries
- [x] ✅ **Wallet equity** — now `equity = balance + Σ unrealized P&L` across open positions; `freeMargin = equity - marginUsed`; `unrealizedPnl` exposed as a separate field on the wallet response. Trade-open and withdrawal guards intentionally still use the conservative `balance - marginUsed` (prevents opening trades / withdrawing on floating winnings, which is how real brokers behave).
- [x] ✅ **Deposit** — create request, screenshot upload, PENDING → APPROVED/REJECTED, admin approval credits wallet via Serializable txn
- [x] ✅ **Withdraw** — create request, bank account validation (name/account/IFSC), free-margin guard, PENDING → APPROVED → COMPLETED / REJECTED
- [x] ✅ **Trading** — open BUY/SELL with leverage 1–400×, margin lock, entry from live ask/bid
- [x] ✅ **Positions** — live P&L over Redis pub/sub (250ms debounce), SL / TP auto-close, manual close with realized P&L, in-memory registry
- [x] ✅ **History** — closed-trades list, filters (date range, side, win/loss), pagination
- [x] ✅ **Market Data** — pluggable provider (`MarketProvider` interface), Twelve Data WebSocket + Mock random-walk, runtime selection via `MARKET_PROVIDER` env, REST quote + WS `quote:tick` push
- [x] ✅ **Admin** — users list, deposits/withdrawals approve/reject, force-close trades, audit logs, wallet adjust, ticket status, symbol visibility toggle
- [x] ✅ **Notifications** — DB writes + WS `notification:new` push, hooks in deposit/withdraw/position-close
- [x] ✅ **Upload** — Cloudinary signed direct-upload (when env vars set) + local-disk dev fallback at `/upload/dev`, 5 MB limit, image/PDF mime gate

### Cross-cutting

- [x] ✅ **Prisma schema** — all 13 tables (users, wallets, wallet_transactions, deposits, withdrawals, positions, trade_history, live_quotes, bank_accounts, notifications, support_tickets, admin_logs, sessions), enums, soft-delete columns, indexes, migrations tracked
- [x] ✅ **Env validation** — class-validator schema, refuses placeholder JWT secrets in prod, requires ≥16-char secrets
- [x] ✅ **Security headers** — helmet (HSTS, X-Frame-Options, X-Content-Type-Options, X-DNS-Prefetch-Control)
- [x] ✅ **Compression** — gzip on REST, WS bypassed
- [x] ✅ **Trust proxy** — `req.ip` correct behind nginx
- [x] ✅ **Logging** — pino structured JSON in prod, pretty in dev, redacts auth/cookie headers, ignores `/health*`
- [x] ✅ **Health endpoints** — `/health` liveness, `/health/ready` checks DB + Redis
- [x] ✅ **Graceful shutdown** — `enableShutdownHooks()`, provider WS closes, Redis quits, Prisma disconnects
- [x] ✅ **CORS** — comma-separated allow-list from env
- [x] ✅ **Validation** — global `ValidationPipe` (whitelist + transform + forbidUnknown)
- [x] ✅ **Swagger** — `/docs` in non-prod, gated behind `SWAGGER_ENABLED` in prod

---

## Frontend — User app (Next.js 14)

- [x] ✅ **Login / signup pages** — wired to `/auth/*`, Zustand auth store, persisted tokens
- [x] ✅ **Quotes** — live prices over WS, sparkline, category filter (Forex / Indices / Commodity / Crypto), search, opens trade modal
- [x] ✅ **Positions** — open positions list, live P&L stream, total margin / floating P&L summary, close button
- [x] ✅ **History** — closed trades, win/loss filter, date range, pagination
- [x] ✅ **Profile** — user info, wallet summary, logout
- [x] ✅ **More menu** — entry points to deposit / withdraw / bank / tickets
- [x] ✅ **Trade ticket modal** — Buy / Sell, leverage slider, SL / TP, margin preview
- [x] ✅ **Bottom-tab nav, Socket.IO client, React Query, Zustand**
- [x] ✅ **More menu sub-pages** — all six previously-stubbed pages now real: portfolio (stats, exposure breakdown, equity curve, P&L by symbol), market-analysis (top movers, volatility, full table by category, live WS-driven), leverage-fund (info + exposure calculator), bank-account (IndiaSmartTrade receiving banks + withdrawal copy), tickets (full thread UI + new user-side `/tickets` API), settings (profile edit, avatar upload, sign out)

---

## Frontend — Admin app (Next.js 14)

- [x] ✅ **Login** — admin role gate (USER blocked)
- [x] ✅ **Dashboard / analytics** — pending counts, exposure by symbol, recent audit logs
- [x] ✅ **Users** — list + detail
- [x] ✅ **Deposits** — pending/approved/rejected tabs, approve/reject with reason, 5s refetch
- [x] ✅ **Withdrawals** — same workflow, status badges
- [x] ✅ **Trades** — open/closed view, force-close, liquidation check
- [x] ✅ **Bank accounts** — CRUD + activate/deactivate
- [x] ✅ **Tickets** — list with status filter, click to open detail modal with full thread (USER/ADMIN bubbles), reply box, and one-click status row (OPEN/PENDING/RESOLVED/CLOSED). Reply auto-flips OPEN → PENDING. Backed by new `GET /admin/tickets/:id`.
- [x] ✅ **Symbols** — list of all 12 instruments grouped by category, per-row visible/hidden toggle wired to `PATCH /admin/market/:symbol/visibility`. New `GET /admin/symbols` endpoint returns all symbols with current visibility flags.
- [x] ✅ **Audit logs** — admin action timeline

---

## Infra / Ops

- [x] ✅ **Backend Dockerfile** — multi-stage Alpine, non-root, tini, embedded `HEALTHCHECK`
- [x] ✅ **Frontend Dockerfiles** (user + admin) — Next.js standalone output
- [x] ✅ **docker-compose.yml** (dev) — Postgres 16 + Redis 7
- [x] ✅ **docker-compose.prod.yml** — full stack + `api-migrate` one-shot + nginx
- [x] ✅ **nginx/prod.conf** — single-host routing, WS upgrade for `/api/socket.io/`
- [x] ✅ **PM2 ecosystem.config.js** — alternative VM deploy (api cluster, frontends fork)
- [x] ✅ **.env.prod.example** — every required secret with comments
- [x] ✅ **.dockerignore** — excludes node_modules, .next, dist, .env, regenerated _shared
- [ ] ❌ **Sentry** — no SDK installed, no DSN wired
- [ ] ❌ **Prometheus / metrics** — no `/metrics` endpoint
- [ ] ❌ **Postgres backups** — no `pg_dump` cron / managed PITR documented
- [ ] ❌ **CI/CD** — no `.github/workflows/`, no GitLab CI, nothing
- [ ] ❌ **Tests** — `backend/test/` empty, zero `*.spec.ts` / `*.test.ts` files repo-wide

---

## Prod-blocker summary

These are the **only** items actually blocking a real production launch:

1. ❌ **No automated tests** — at minimum, smoke tests for auth + open/close position + deposit approve flow
2. ❌ **No error tracking** — wire Sentry (10 min: `@sentry/nestjs` + DSN in env)
3. ❌ **No DB backup strategy** — either managed Postgres with PITR or a `pg_dump` cron sidecar
4. ❌ **No CI** — even a single GitHub Actions job (lint + tsc + `prisma validate` + docker build) catches 80% of regressions
5. ~~Wallet equity does not include unrealized P&L~~ ✅ Fixed 2026-05-10 — `/wallet/me` now reports true equity

## Nice-to-have (not blocking)

- ~~More-menu sub-pages~~ ✅ Fixed 2026-05-10 — all six built (portfolio, market-analysis, leverage-fund, bank-account, tickets, settings); user-side `/tickets` API added
- ~~Indian market support~~ ✅ Added 2026-05-16 — NIFTY 50, BANK NIFTY, top 15 NSE stocks. Real-time prices via NSE public API (3s poll, cookie warmup, mock fallback). New `multi` market provider mode composites Twelve Data (global) + NSE (Indian). Trading blocked outside 9:15-15:30 IST + NSE holidays. Lot-size enforced. ₹ display in user/admin UI.
- ~~Email provider~~ ✅ Migrated 2026-05-17 — nodemailer/SMTP → Resend SDK. Dev-mode console fallback when Resend rejects (test sender + non-owner recipient). `AUTH_OTP_ENABLED=false` env flag added for dev convenience (skip OTP step entirely).

---

## Production launch checklist

See [`docs/PRODUCTION_CHECKLIST.md`](docs/PRODUCTION_CHECKLIST.md) for the full launch plan — domain + email + AWS infrastructure + secrets rotation + monitoring + legal.
- KYC document upload + admin review flow (schema has slots, no UI)
- Per-user rate limiting on top of global throttler
- Email / SMS provider for OTP / notifications (currently in-app only)
- Audit log export (CSV)
- Multi-currency support (currently INR-only)

---

## What's actually production-ready right now

A user can: sign up → log in → see live forex prices → open a leveraged BUY/SELL trade → watch P&L tick in real time → hit SL/TP or close manually → request a deposit (with screenshot) or withdrawal → an admin reviews and approves → wallet credits/debits atomically → trade history persists.

That entire core loop is **done and shippable today** as a soft-launch / closed-beta. The four blockers above (tests, Sentry, backups, CI) are what separate "shippable" from "I'd happily put a real-money brand name on it."
