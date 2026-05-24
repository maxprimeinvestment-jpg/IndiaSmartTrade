/**
 * PM2 ecosystem for VM-based deployments.
 *
 * On the VM:
 *   npm ci --omit=dev (per app); npm run build; pm2 start ecosystem.config.js
 *   pm2 save && pm2 startup
 *
 * For Postgres/Redis we recommend a managed service (RDS, ElastiCache, etc.)
 * and pointing DATABASE_URL/REDIS_URL at it. PM2 only manages the Node apps.
 *
 * Place a real .env file alongside each app and load it with `--env-file`,
 * or feed env values via PM2's env block (set with `pm2 set` for secrets).
 */
module.exports = {
  apps: [
    {
      name: 'indiasmarttrade-api',
      cwd: './backend',
      script: 'dist/main.js',
      instances: process.env.INDIASMARTTRADE_API_INSTANCES || 'max',
      exec_mode: 'cluster',
      max_memory_restart: '600M',
      kill_timeout: 8000,
      wait_ready: false,
      env: {
        NODE_ENV: 'production',
        PORT: 4000,
      },
    },
    {
      name: 'indiasmarttrade-user',
      cwd: './frontend-user',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3010',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
      },
    },
    {
      name: 'indiasmarttrade-admin',
      cwd: './frontend-admin',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3011',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
