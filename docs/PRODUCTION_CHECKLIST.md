# IndiaSmartTrade — Production Launch Checklist

Everything you need to take this from "running on my laptop" to "real users on the internet".

Grouped by phase; do them roughly in order. Each line has an estimate. Tick them off as you go.

---

## Phase 1 — External accounts (1-2 hours total)

You'll need accounts at these services. Most have free tiers that cover a small launch.

- [ ] **Domain registrar** (~₹800-1500/year) — pick one:
  - [Namecheap](https://namecheap.com) — cheapest, good UI
  - [Cloudflare Registrar](https://cloudflare.com/products/registrar/) — at-cost pricing, no markup (recommended if you'll also use Cloudflare DNS)
  - GoDaddy (avoid — overpriced renewals)
- [ ] **AWS account** ([signup](https://aws.amazon.com)) — credit card required, free tier covers most of year 1
- [ ] **Resend** ([signup](https://resend.com)) — already done. Free tier: 100 emails/day, 3000/month.
- [ ] **Sentry** ([signup](https://sentry.io)) — error tracking. Free tier: 5k errors/month.
- [ ] **UptimeRobot** ([signup](https://uptimerobot.com)) or **BetterStack** — uptime monitoring. Free: 50 monitors at 5-min interval.
- [ ] **Cloudflare** (free) — even if domain is elsewhere, use Cloudflare in front for DDoS protection + CDN.
- [ ] **GitHub** — already set up. Will need Actions for CI.
- [ ] **Twelve Data** — paid plan if you want live forex in prod. Free tier WS keeps dropping (you've seen this). Upgrade to Grow ($29/mo) for stable WS.
- [ ] **NSE** — no signup; public API is free. ✅ already integrated.

---

## Phase 2 — Domain & email setup (1 hour)

### Pick your domain

Domain confirmed: `indiasmarttrade.com`.

### DNS records to add (in Cloudflare or registrar's DNS panel)

| Type | Name | Value | Purpose |
|---|---|---|---|
| A | `@` | `<EC2 elastic IP>` | apex → frontend-user |
| A | `admin` | `<EC2 elastic IP>` | admin app |
| A | `api` | `<EC2 elastic IP>` | API (or share with @) |
| CNAME | `www` | `indiasmarttrade.com` | redirect www → apex |
| TXT | `@` | `v=spf1 include:resend.com ~all` | Resend SPF |
| TXT | `resend._domainkey` | (from Resend dashboard) | Resend DKIM |
| MX | `@` | `feedback-smtp.us-east-1.amazonses.com 10` | Resend return-path (optional) |

### Verify your domain in Resend

1. https://resend.com/domains → **Add Domain** → enter `indiasmarttrade.com`
2. Add the DNS records Resend shows you
3. Wait 5-30 min, click **Verify**
4. Update `backend/.env.prod`:
   ```env
   RESEND_FROM="IndiaSmartTrade <no-reply@indiasmarttrade.com>"
   AUTH_OTP_ENABLED=true
   ```

After this you can send mail to anyone (not just `yadavsandeep6004@gmail.com`).

### Email addresses to create

You don't need a mailbox for these — they're "from" addresses, plus a couple of forwarders:

- `no-reply@indiasmarttrade.com` — used by Resend as `From:` for OTPs
- `support@indiasmarttrade.com` → forward to your real Gmail
- `legal@indiasmarttrade.com` → forward to your real Gmail
- `admin@indiasmarttrade.com` → forward to your real Gmail

Cloudflare Email Routing does the forwarding for free.

---

## Phase 3 — AWS infrastructure (4-8 hours)

Follow [`docs/AWS_DEPLOYMENT.md`](AWS_DEPLOYMENT.md) for step-by-step. The services you'll provision:

### Minimum stack for soft-launch (~$30/mo)

- [ ] **EC2 t3.small** — runs backend + both Next.js apps + nginx via `docker compose -f docker-compose.prod.yml`. (~$15/mo)
- [ ] **Elastic IP** — fixed public IP for the EC2. (~free if attached)
- [ ] **EBS volume** — 30GB gp3 for the EC2. (~$3/mo)
- [ ] **Route 53 hosted zone** — DNS. (~$0.50/mo) Or skip and use Cloudflare DNS for free.
- [ ] **Security group** — open 80, 443 to internet; 22 to your IP only.
- [ ] **SSL via certbot** on the EC2 itself — free (Let's Encrypt). Auto-renewal cron.
- [ ] **S3 bucket** for deposit screenshots — replaces Cloudinary if you want fully self-hosted uploads. (~$0.50/mo for low traffic)

### Recommended upgrade once you have real users (~$80/mo)

- [ ] **RDS Postgres db.t4g.micro** — managed Postgres with daily backups + point-in-time recovery. Replaces Docker postgres on EC2. (~$15/mo)
- [ ] **ElastiCache Redis cache.t4g.micro** — managed Redis. Replaces Docker redis on EC2. (~$11/mo)
- [ ] **CloudFront** in front of S3 + the EC2 — CDN for static assets + DDoS protection. (~free for low traffic)
- [ ] **AWS SES** — if you outgrow Resend's free tier. Pay-per-use, ~$0.10 per 1000 emails.
- [ ] **CloudWatch logs + metrics** — paid by GB ingested. Cheap until you grow.

### Production-grade (when you have meaningful traffic, ~$300/mo)

- [ ] **ECS Fargate** or **App Runner** — replace EC2 with managed container orchestration
- [ ] **Application Load Balancer** — health checks, auto-routing, zero-downtime deploys
- [ ] **Multi-AZ RDS** — automatic failover
- [ ] **WAF** — block common attacks at the load-balancer level

---

## Phase 4 — Code hardening before deploy (4-6 hours)

### Must-do — secrets

- [ ] **Rotate every secret that has ever been in a chat, screenshot, or Slack message:**
  - JWT_ACCESS_SECRET (generate fresh 32-byte base64)
  - JWT_REFRESH_SECRET (different from access)
  - RESEND_API_KEY (rotate at https://resend.com/api-keys)
  - MARKET_API_KEY (rotate at twelvedata dashboard)
  - POSTGRES_PASSWORD (32+ random chars)
  - REDIS_PASSWORD (32+ random chars)
  - Any GitHub PATs you've shared
- [ ] **Use AWS Secrets Manager or Parameter Store** instead of a `.env.prod` file on the server. Backend reads from env at boot; secrets injected by ECS task definition or a small `aws ssm get-parameters` wrapper. (~$1/mo for a few dozen secrets)
- [ ] **Confirm `.env.prod` is in `.gitignore`** ✅ already done.

### Must-do — auth & access

- [ ] `AUTH_OTP_ENABLED=true` in prod env (we have it `false` for dev).
- [ ] Restrict `CORS_ORIGINS` to your real domain only — no localhost.
- [ ] Disable Swagger in prod: leave `SWAGGER_ENABLED=false` (already gated).
- [ ] Set up the seeded SUPER_ADMIN via the bootstrap script:
  ```bash
  npm run create-admin -- --email admin@indiasmarttrade.com --password "<strong>" --name "Admin"
  ```
  Then **remove the seed-from-dev SUPER_ADMIN** (`trader@indiasmarttrade.com`) — that account currently has the same password we used for testing.
- [ ] **Remove the hardcoded dev credentials** from `frontend-user/src/app/(auth)/login/page.tsx` (the `trader@indiasmarttrade.com` / `Password1` defaults — leak risk).

### Should-do — observability

- [ ] **Wire up Sentry** in backend:
  ```bash
  npm install @sentry/nestjs
  ```
  Init in `main.ts`, set `SENTRY_DSN` env. Errors auto-report.
- [ ] **Wire up Sentry** in both frontends similarly — `@sentry/nextjs`.
- [ ] **Structured request logging** — already done (pino).
- [ ] **`/metrics` endpoint** if you want Prometheus later. Skip for now.

### Should-do — tests (currently zero)

Minimum smoke tests so a bad deploy can't ship:

- [ ] Auth: signup → login → me returns user
- [ ] Trade: open position → close position → wallet debited/credited correctly
- [ ] Admin: deposit approve flow

Even 5-10 specs catch most regressions. Estimated 3-4 hours.

### Should-do — CI

- [ ] **`.github/workflows/ci.yml`** that runs on every PR:
  - `npm ci` in all 3 apps
  - `tsc --noEmit` in all 3
  - `prisma validate` in backend
  - `docker build` for all 3 Dockerfiles (validates them)
  - Tests (when they exist)

This single workflow catches 80% of broken-main commits.

---

## Phase 5 — Deploy & smoke test (2-4 hours)

Follow [`docs/AWS_DEPLOYMENT.md`](AWS_DEPLOYMENT.md). Highlights:

- [ ] SSH into EC2, install Docker + git + certbot
- [ ] Clone repo, copy `.env.prod.example` → `.env.prod`, fill in real values
- [ ] `docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build`
- [ ] `docker compose -f docker-compose.prod.yml exec api-migrate npm run prisma:migrate -- deploy`
- [ ] `certbot --nginx -d indiasmarttrade.com -d admin.indiasmarttrade.com -d api.indiasmarttrade.com`
- [ ] Bootstrap an admin (see Phase 4)
- [ ] **Manual smoke test on prod:**
  - Sign up new account (OTP arrives in real inbox)
  - Verify OTP, log in
  - Open EUR/USD trade, see live price tick
  - Open RELIANCE trade during NSE hours (or verify "market closed" outside)
  - Request deposit, attach screenshot
  - Log into admin app, approve deposit
  - Confirm wallet credited
  - Close trade, confirm P&L hits wallet
  - Withdraw, admin approves, wallet debited
- [ ] **Test forgot-password** end-to-end with a real email
- [ ] **Test password reset** completes and old sessions are revoked

---

## Phase 6 — Monitoring & alerting (2-3 hours)

- [ ] **UptimeRobot or BetterStack** — monitor `https://api.indiasmarttrade.com/health` every 5 min. Alert via email/Slack on failure.
- [ ] **Sentry alerts** — Slack/email when error rate spikes above baseline.
- [ ] **CloudWatch alarms** — CPU > 80%, RDS storage < 20% free, RDS connections > 80% of max.
- [ ] **Disk-space monitor** on EC2 (logs can fill `/var/log` fast).
- [ ] **Daily Postgres backup verification** — RDS automated backups are useless if you've never restored from one. Test the restore process once.
- [ ] **Status page** (optional, free tier on BetterStack/Instatus) — somewhere users can check during outages.

---

## Phase 7 — Legal / compliance (varies — talk to a lawyer)

Critical for anything finance-adjacent, even simulated.

- [ ] **Terms of Service** page (`/terms`)
- [ ] **Privacy Policy** page (`/privacy`) — must say what you collect, how long you keep it
- [ ] **Risk disclosure** clearly stating: simulation, no real money, educational, no investment advice. Make this prominent.
- [ ] **Age gate** — 18+ for trading sims in India
- [ ] **Cookie consent banner** if any EU users (GDPR)
- [ ] **DPDP Act compliance** for Indian users (Digital Personal Data Protection Act 2023)
- [ ] **SEBI disclaimer** — make absolutely clear you are NOT a SEBI-registered broker, this is a paper-trading simulator
- [ ] **Contact / Grievance email** — `grievance@indiasmarttrade.com` per Indian IT Rules 2021
- [ ] **Account deletion flow** — users must be able to delete their data on request

---

## Phase 8 — Post-launch (ongoing)

- [ ] **Renew Let's Encrypt cert** — should be auto, but set a calendar reminder for 60 days
- [ ] **Renew domain** annually
- [ ] **Refresh NSE 2027 holidays** in `shared/market.ts` come December
- [ ] **Rotate JWT secrets** every 6-12 months (forces all users to re-login — schedule for low-traffic time)
- [ ] **Backup restore drill** quarterly
- [ ] **Dependency updates** monthly (`npm audit fix`, Dependabot PRs)
- [ ] **Read access logs** weekly for anomalies

---

## What you DON'T need for soft-launch

These are common production checklist items that don't apply to IndiaSmartTrade's current scope:

- ❌ KYC integration — only needed if you handle real money
- ❌ Payment gateway — same
- ❌ AML compliance — same
- ❌ Multi-AZ / multi-region — overkill until you have real traffic
- ❌ Kubernetes — Docker Compose on one EC2 is fine for first 1000 users
- ❌ Microservices split — backend is small, single service is correct

---

## Estimated total

- **Soft-launch ready (Phases 1, 2, 4 must-dos, 5, 6 basics, 7 minimum):** ~3 working days, ~$30/mo infra
- **Real-launch ready (everything above + tests + CI + better monitoring):** ~2 weeks, ~$80/mo infra
- **Scale-ready (everything + Phase 3 prod-grade + Phase 8 hardening):** ~1 month + ongoing

The current code (Indian market live, OTP toggle, full trading loop, admin tools, deposits/withdrawals) is already complete enough for soft-launch — the work above is mostly infrastructure, secrets, and operational concerns, not feature work.
