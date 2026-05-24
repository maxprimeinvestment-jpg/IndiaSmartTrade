# Environment Variables

## Files

| File                                | Committed? | Loaded by                             |
| ----------------------------------- | ---------- | ------------------------------------- |
| `.env.example` (root)               | Yes        | Documentation only                    |
| `backend/.env`                      | **No**     | NestJS `@nestjs/config` at boot       |
| `backend/.env.example`              | Yes        | Template for the above                |
| `frontend-user/.env.local`          | **No**     | Next.js (only `NEXT_PUBLIC_*` reach the browser) |
| `frontend-user/.env.example`        | Yes        | Template                              |
| `frontend-admin/.env.local`         | **No**     | Same                                  |
| `frontend-admin/.env.example`       | Yes        | Template                              |

`.gitignore` is already configured to exclude `.env`, `.env.local`, and `.env.*.local` while keeping `.env.example`.

## Naming convention

- **Backend** keys are uppercase snake-case, no prefix: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `REDIS_URL`.
- **Frontend** keys that need to be exposed to the browser are prefixed `NEXT_PUBLIC_*`. Server-only frontend vars (used only in route handlers / server components) drop the prefix.
- **Secrets** never get a `NEXT_PUBLIC_` prefix.

## Backend (`backend/.env`)

```
NODE_ENV=development
PORT=4000

# Postgres
DATABASE_URL=postgresql://indiasmarttrade:indiasmarttrade_dev_password@localhost:5433/indiasmarttrade?schema=public

# Redis
REDIS_URL=redis://localhost:6380

# JWT
JWT_ACCESS_SECRET=replace-me
JWT_ACCESS_TTL=15m
JWT_REFRESH_SECRET=replace-me-too
JWT_REFRESH_TTL=30d

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:3001

# Cloudinary (uploads)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_UPLOAD_PRESET=indiasmarttrade_screenshots

# Market data provider (set in Agent 5)
MARKET_PROVIDER=
MARKET_API_KEY=
```

## Frontend user (`frontend-user/.env.local`)

```
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=http://localhost:4000
NEXT_PUBLIC_APP_NAME=IndiaSmartTrade
```

## Frontend admin (`frontend-admin/.env.local`)

```
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=http://localhost:4000
NEXT_PUBLIC_APP_NAME=IndiaSmartTrade Admin
```

## Production

Production secrets are injected via the deploy host (PM2 `ecosystem.config.js` env block, or a managed secret store), not committed. The same key names are used; only values change.
