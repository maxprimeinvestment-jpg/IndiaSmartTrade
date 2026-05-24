# Deployment

## Local development

```bash
docker compose up -d                # postgres + redis
cd backend && npm install && npx prisma migrate dev && npm run start:dev
cd frontend-user && npm install && npm run dev
cd frontend-admin && npm install && npm run dev -- -p 3001
```

| Service           | URL                             |
| ----------------- | ------------------------------- |
| frontend-user     | http://localhost:3000           |
| frontend-admin    | http://localhost:3001           |
| backend (REST)    | http://localhost:4000           |
| backend (Swagger) | http://localhost:4000/docs      |
| backend (WS)      | ws://localhost:4000/socket.io   |
| postgres          | localhost:5433 (indiasmarttrade/indiasmarttrade_dev_password) |
| redis             | localhost:6380                  |

## Production topology

```
                     Internet
                        │
                  ┌─────▼──────┐
                  │   Nginx    │  TLS terminate, route by host
                  └──┬──┬──┬───┘
                     │  │  │
         ┌───────────┘  │  └────────────┐
         ▼              ▼               ▼
   indiasmarttrade.com    admin.indiasmarttrade.com   api.indiasmarttrade.com
   (PM2 :3000)   (PM2 :3001)         (PM2 :4000)
   frontend-user  frontend-admin     backend
                                          │
                              ┌───────────┼───────────┐
                              ▼           ▼           ▼
                          Postgres 16  Redis 7   Cloudinary
```

### PM2 ecosystem (added in Agent 9)

`ecosystem.config.js` will declare three apps:

```js
module.exports = {
  apps: [
    {
      name: 'indiasmarttrade-user',
      cwd: './frontend-user',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      instances: 1,
      exec_mode: 'fork',
    },
    {
      name: 'indiasmarttrade-admin',
      cwd: './frontend-admin',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3001',
      instances: 1,
      exec_mode: 'fork',
    },
    {
      name: 'indiasmarttrade-api',
      cwd: './backend',
      script: 'dist/main.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: { /* injected by deploy tool */ },
    },
  ],
};
```

### Nginx

See [`nginx/prod.conf`](../nginx/prod.conf) — single-host, path-based routing (`/` → user, `/admin` → admin, `/api/*` → backend). The `/api/socket.io/` location adds the WebSocket `Upgrade` headers and a 600s read/send timeout for long-lived connections. This is the file `docker-compose.prod.yml` mounts at `/etc/nginx/conf.d/default.conf`.

### TLS

Use Let's Encrypt via certbot for the three hostnames. The Nginx template is HTTP-only — add SSL listener blocks during prod setup (Agent 9).

## Database migrations

```bash
cd backend
npx prisma migrate deploy   # production
npx prisma migrate dev      # development (interactive)
```

Migrations are committed under `backend/prisma/migrations/` and run as part of the deploy step before app start.

## Backups

- Postgres: nightly logical dump (`pg_dump`) to object storage; weekly base backup if using a managed service with point-in-time recovery, prefer that.
- Redis: AOF is on (`--appendonly yes` in `docker-compose.yml`). Production should use a managed Redis with backups; the local container's volume is dev-only.
- Cloudinary: provider-managed.

## Monitoring (Agent 9)

- App logs → stdout, captured by PM2 + shipped to a log aggregator.
- Metrics: `/health` endpoint on backend; Prometheus exporter optional.
- Sentry SDKs in all three apps for error reporting.
