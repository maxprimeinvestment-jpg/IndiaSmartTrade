# Deploying IndiaSmartTrade to AWS

This guide walks you from a fresh AWS account to a working production deploy on a single EC2 instance running everything via Docker Compose. Postgres and Redis run as containers on the same VM — simplest path, perfect for soft-launch / closed-beta. Once you're past that, see [Scaling out](#scaling-out-graduating-from-single-vm) at the bottom.

---

## What you need before you start

Buy / set up these once, then keep the values handy:

| Thing | Purpose | Where |
| --- | --- | --- |
| **AWS account** | EC2, Route 53, billing | aws.amazon.com |
| **Domain name** | e.g. `indiasmarttrade.com` | any registrar (Route 53, Namecheap, GoDaddy) |
| **SSH keypair** | log in to EC2 | EC2 console → Key Pairs (download the `.pem` file) |
| **Twelve Data API key** | live forex feed | twelvedata.com (free tier works) |
| **Strong secrets** | JWT + DB + Redis passwords | generate with `openssl rand -base64 48` (4 of them) |
| **Cloudinary account** *(optional)* | screenshot uploads | cloudinary.com — without it the app falls back to local disk |

Local tools you'll need: `ssh`, `git`, a terminal. That's it.

---

## Architecture (single VM)

```
                     ┌──────────────────────────────────────────────┐
   Internet ─── 80/443 ──► nginx (Docker) ──┬──► user-app  :3010
                                           ├──► admin-app :3011
                                           └──► api       :4000
                                                  ↕
                                            postgres :5432  (Docker volume)
                                            redis    :6379  (Docker volume)
                     └──────────────────────────────────────────────┘
                                       single EC2 instance
```

Everything is wired up by `docker-compose.prod.yml` already in the repo — you just provision the VM and run two commands.

**Why a single VM?** It's the cheapest, simplest, and good for up to a few thousand active users. When you outgrow it, the migration path is in [Scaling out](#scaling-out-graduating-from-single-vm).

---

## Step 1 — Launch the EC2 instance

In the AWS Console → **EC2** → **Launch instance**.

| Field | Value |
| --- | --- |
| Name | `indiasmarttrade-prod` |
| AMI | **Ubuntu Server 22.04 LTS** (free-tier eligible) |
| Instance type | **t3.medium** (2 vCPU, 4 GB RAM) — minimum for all 6 containers comfortably. `t3.small` works for testing only. |
| Key pair | the keypair you created above |
| Storage | **30 GB gp3** (default 8 GB is not enough) |
| Network | default VPC, auto-assign public IP **on** |
| Security group | create new, see below |

**Security group rules (inbound):**

| Type | Port | Source | Why |
| --- | --- | --- | --- |
| SSH | 22 | **My IP** | your laptop only |
| HTTP | 80 | 0.0.0.0/0 | redirect → HTTPS + certbot challenge |
| HTTPS | 443 | 0.0.0.0/0 | actual traffic |

Do **not** open 4000 / 3010 / 3011 / 5432 / 6379 to the public — nginx proxies everything. Click Launch.

---

## Step 2 — Allocate an Elastic IP

A fresh EC2 public IP changes every reboot. An Elastic IP is permanent and free as long as it's attached.

EC2 Console → **Elastic IPs** → **Allocate** → after it appears, **Actions → Associate Elastic IP address** → pick the `indiasmarttrade-prod` instance.

Copy this IP — you'll point your domain at it next.

---

## Step 3 — Point your domain at the IP

In your DNS provider (Route 53 or wherever) add **A records**:

| Name | Type | Value | TTL |
| --- | --- | --- | --- |
| `@` (or `indiasmarttrade.com`) | A | your Elastic IP | 300 |
| `www` | A | your Elastic IP | 300 |

If you also want a separate `admin.indiasmarttrade.com` host, add an A record for it too. Otherwise the admin app is reachable at `indiasmarttrade.com/admin` automatically.

DNS takes anywhere from 30 seconds to a few hours to propagate. Verify with:

```bash
dig +short indiasmarttrade.com    # should print the Elastic IP
```

---

## Step 4 — SSH in and install Docker

From your laptop:

```bash
chmod 600 ~/Downloads/indiasmarttrade-key.pem
ssh -i ~/Downloads/indiasmarttrade-key.pem ubuntu@<elastic-ip>
```

On the server, install Docker (one-time):

```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
exit                    # log out so the group change takes effect
```

SSH back in:

```bash
ssh -i ~/Downloads/indiasmarttrade-key.pem ubuntu@<elastic-ip>
docker --version        # confirm install
```

---

## Step 5 — Clone the repo

```bash
sudo apt install -y git
git clone https://github.com/<your-org>/indiasmarttrade.git
cd indiasmarttrade
```

If the repo is private, create a GitHub deploy key on the server:

```bash
ssh-keygen -t ed25519 -C "indiasmarttrade-prod" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub
```

Paste that public key into your repo → Settings → Deploy keys, then re-run the clone with `git@github.com:...` URL.

---

## Step 6 — Fill in production secrets

```bash
cp .env.prod.example .env.prod
nano .env.prod
```

Replace every placeholder. Use `openssl rand -base64 48` on your laptop to generate four strong values:

```bash
# example output — generate your own, do NOT use these
POSTGRES_PASSWORD=<48-byte random>
REDIS_PASSWORD=<48-byte random>
JWT_ACCESS_SECRET=<48-byte random>
JWT_REFRESH_SECRET=<different 48-byte random>
```

Required values:

```env
HTTP_PORT=80
POSTGRES_USER=indiasmarttrade
POSTGRES_PASSWORD=...        # generated above
POSTGRES_DB=indiasmarttrade
REDIS_PASSWORD=...           # generated above
JWT_ACCESS_SECRET=...        # generated above
JWT_REFRESH_SECRET=...       # generated above (different value!)
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=30d
CORS_ORIGINS=https://indiasmarttrade.com,https://www.indiasmarttrade.com
NEXT_PUBLIC_API_URL=https://indiasmarttrade.com/api
NEXT_PUBLIC_WS_URL=https://indiasmarttrade.com/api
MARKET_PROVIDER=twelvedata
MARKET_API_KEY=<your-twelvedata-key>
# Cloudinary — leave blank if you don't have an account
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_UPLOAD_PRESET=indiasmarttrade_screenshots
```

Save and close (`Ctrl+O`, `Enter`, `Ctrl+X` in nano).

> **Important** — never commit `.env.prod` to git. The `.gitignore` already excludes it, but double-check before any future `git add`.

---

## Step 7 — Build images and bring the stack up

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod build
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
docker compose -f docker-compose.prod.yml --env-file .env.prod ps
```

You should see 6 services in `running` state: `postgres`, `redis`, `api`, `user-app`, `admin-app`, `nginx`. The first build takes 5–8 minutes; subsequent rebuilds are much faster thanks to layer caching.

If `api` is stuck in `restarting`, check:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod logs api --tail 50
```

Most common cause: bad env values (e.g. JWT secrets too short, DB password mismatch).

---

## Step 8 — Run database migrations

The first run only creates an empty Postgres. Apply the schema:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm api-migrate
```

This runs `prisma migrate deploy` against your live DB. You'll see something like `13 migrations applied` and the container exits. Re-run any time you `git pull` new migrations.

Verify the API is responding:

```bash
curl http://localhost/api/health/ready
# → {"status":"ok","db":true,"redis":true,...}
```

---

## Step 9 — Bootstrap your first admin user

The public signup flow is for regular users only — admins must be created out-of-band so a stranger can't grant themselves the role. Use the bundled `create-admin` script. It runs inside the API container (Prisma client + bcrypt are already installed there):

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec api \
  npm run create-admin -- \
    --email you@example.com \
    --password 'StrongPasswordHere' \
    --name "Your Name" \
    --role SUPER_ADMIN
```

Output:

```
✓ Created SUPER_ADMIN: you@example.com (id 4f1c…)
```

You can now log in to `https://indiasmarttrade.com/admin` with that email + password. Re-run the script (with the same email) to update an existing admin's password or change their role.

> The script bypasses the email-OTP signup flow on purpose — the first admin must be created before email is even configured. After this you can use the same script to add more admins, or promote existing users by email.

---

## Step 10 — Add HTTPS (free, automatic)

The bundled nginx config is HTTP-only. Use Certbot to terminate TLS in front of nginx.

The cleanest path is the Certbot-as-Docker-companion pattern, but the simplest is **host-level certbot with a stop-start dance**. Here's the simple way:

```bash
# Install certbot on the host
sudo apt install -y certbot

# Stop nginx temporarily so certbot can bind port 80
docker compose -f docker-compose.prod.yml --env-file .env.prod stop nginx

# Issue the cert (interactive — answer the email + ToS prompts)
sudo certbot certonly --standalone \
  -d indiasmarttrade.com -d www.indiasmarttrade.com

# Cert files land in /etc/letsencrypt/live/indiasmarttrade.com/
sudo ls /etc/letsencrypt/live/indiasmarttrade.com/
# → fullchain.pem  privkey.pem
```

Now mount those into nginx and switch to HTTPS:

```bash
nano nginx/prod.conf
```

Replace the `server { listen 80; ... }` block with:

```nginx
server {
  listen 80;
  server_name indiasmarttrade.com www.indiasmarttrade.com;
  return 301 https://$host$request_uri;
}

server {
  listen 443 ssl http2;
  server_name indiasmarttrade.com www.indiasmarttrade.com;

  ssl_certificate     /etc/letsencrypt/live/indiasmarttrade.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/indiasmarttrade.com/privkey.pem;
  ssl_protocols TLSv1.2 TLSv1.3;

  # ... keep all the existing location / location /api/ etc blocks ...
}
```

Mount the cert dir into the nginx container — edit `docker-compose.prod.yml`, find the `nginx` service, and add to its `volumes:` list:

```yaml
      - /etc/letsencrypt:/etc/letsencrypt:ro
```

Also expose 443 — change `ports:` to:

```yaml
    ports:
      - "80:80"
      - "443:443"
```

Bring nginx back up:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d nginx
```

Visit `https://indiasmarttrade.com` — green padlock, real HTTPS.

**Auto-renew (do this once):**

```bash
sudo crontab -e
# add this line:
0 3 * * * certbot renew --pre-hook "docker compose -f /home/ubuntu/indiasmarttrade/docker-compose.prod.yml --env-file /home/ubuntu/indiasmarttrade/.env.prod stop nginx" --post-hook "docker compose -f /home/ubuntu/indiasmarttrade/docker-compose.prod.yml --env-file /home/ubuntu/indiasmarttrade/.env.prod start nginx"
```

Lets-Encrypt certs are valid for 90 days; this re-runs every night and renews when needed.

---

## Step 11 — Configure email (OTP signup + password reset)

Without SMTP configured, signup OTPs and password-reset codes are logged to the API container's stdout instead of being emailed. That's fine for testing but **must be wired up before real users sign up**.

The fastest path on AWS is **SES (Simple Email Service)** — same account, no extra signup, generous free tier (62k emails/month from EC2).

1. **Verify your sending domain.**
   AWS Console → **SES** → **Verified identities** → **Create identity** → Domain `indiasmarttrade.com`. SES gives you DNS records (3 CNAMEs for DKIM, optionally one TXT for SPF). Add them to Route 53 (one click via the SES "Publish DNS records" button if you use Route 53 for the domain).
   Wait 5–15 minutes for `Verification status: Verified`.

2. **Get out of the SES sandbox.**
   New SES accounts can only send to verified emails. Click **Account dashboard → Request production access**. Fill the form — explain that you're sending transactional OTPs/password resets to opted-in users (not marketing). Approval is typically same-day.

3. **Create SMTP credentials.**
   SES Console → **SMTP settings** → **Create SMTP credentials**. This makes a hidden IAM user with the right permission and shows a username + password **once** — copy both. The endpoint will be `email-smtp.<region>.amazonaws.com`.

4. **Drop them into `.env.prod` and restart `api`:**

   ```env
   SMTP_HOST=email-smtp.us-east-1.amazonaws.com
   SMTP_PORT=587
   SMTP_USER=<the IAM SMTP username from step 3>
   SMTP_PASS=<the IAM SMTP password from step 3>
   SMTP_FROM="IndiaSmartTrade <no-reply@indiasmarttrade.com>"
   ```

   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.prod up -d api
   ```

5. **Smoke test.**
   Trigger a signup or "Forgot password" from the user app. The API logs should now read `SMTP configured: email-smtp.us-east-1.amazonaws.com:587` instead of the dev-mode warning, and the OTP arrives in the inbox within seconds.

> Don't want SES? Any SMTP provider works — set `SMTP_HOST/PORT/USER/PASS/FROM` to **Resend** (`smtp.resend.com:587`), **Postmark** (`smtp.postmarkapp.com:587`), **Mailgun**, or **SendGrid**. Resend is the easiest if you don't want to deal with SES domain verification — free tier is 3k/month, sign-up to working email is under 5 minutes.

---

## Step 12 — Final verification

| Check | Expected |
| --- | --- |
| `https://indiasmarttrade.com` | user app loads, padlock green |
| `https://indiasmarttrade.com/admin` | admin login |
| `https://indiasmarttrade.com/api/health/ready` | `{"status":"ok","db":true,"redis":true,...}` |
| Open a trade in the user app | live P&L updates over WebSocket (no errors in browser console) |
| Approve a deposit in admin | wallet credits, audit log entry appears |
| Reboot the EC2 instance | all containers come back up automatically (compose has `restart: unless-stopped`) |

If any of these fail, jump to [Troubleshooting](#troubleshooting).

---

## Day-2 operations

### Deploy a new version

```bash
ssh ubuntu@<ip>
cd indiasmarttrade
git pull
docker compose -f docker-compose.prod.yml --env-file .env.prod build
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm api-migrate   # only if there are new prisma migrations
```

The `up -d` recreates only the changed services; healthy ones keep running.

### View logs

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f api
docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f --tail 200
```

### Database backups

Containerised Postgres needs you to wire up backups yourself. Simplest reliable approach:

```bash
# one-off backup
docker exec $(docker compose -f docker-compose.prod.yml --env-file .env.prod ps -q postgres) \
  pg_dump -U indiasmarttrade indiasmarttrade | gzip > ~/backups/indiasmarttrade-$(date +%F).sql.gz

# nightly cron — add to `crontab -e`
0 2 * * * mkdir -p ~/backups && docker exec $(docker compose -f /home/ubuntu/indiasmarttrade/docker-compose.prod.yml --env-file /home/ubuntu/indiasmarttrade/.env.prod ps -q postgres) pg_dump -U indiasmarttrade indiasmarttrade | gzip > ~/backups/indiasmarttrade-$(date +\%F).sql.gz && find ~/backups -name "*.sql.gz" -mtime +14 -delete
```

Better long-term: ship backups off-VM. Easiest is to also `aws s3 cp ~/backups/*.sql.gz s3://my-indiasmarttrade-backups/` after each dump (install `awscli` and create an IAM user with S3 write).

### Restoring from backup

```bash
gunzip -c ~/backups/indiasmarttrade-2026-05-10.sql.gz | docker exec -i $(docker compose -f docker-compose.prod.yml --env-file .env.prod ps -q postgres) psql -U indiasmarttrade -d indiasmarttrade
```

### Monitoring

For a single-VM deploy, the bare minimum is:

- AWS CloudWatch alarms on the EC2 instance (CPU > 80%, status check fails) — free, set up in the EC2 console.
- A status-page ping to `https://indiasmarttrade.com/api/health` from a free service like UptimeRobot.

Wire Sentry by adding `SENTRY_DSN` to `.env.prod` and the SDK init in `backend/src/main.ts` (a TODO in the codebase).

---

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `api` container restarting | bad env values | `docker compose ... logs api` — usually JWT secret length or DB URL |
| `502 Bad Gateway` from nginx | upstream container down | `docker compose ... ps` — check which one isn't running |
| Browser: "WebSocket failed" | nginx not forwarding `/api/socket.io/` | check `nginx/prod.conf` has the WS upgrade block (it does by default) |
| `prisma migrate deploy` errors | `DATABASE_URL` mismatch | env var must match `${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}` |
| `certbot` says port 80 in use | nginx still running | `docker compose ... stop nginx` first |
| Out of disk space | logs growing | `docker system prune -af` and rotate logs |
| Live forex frozen | Twelve Data key bad / over quota | check `MARKET_API_KEY`; without it the app falls back to mock |

---

## Scaling out (graduating from single-VM)

When you outgrow the single-VM deploy (CPU consistently > 60%, RAM > 80%, or you want zero-downtime deploys), do this in order — **each step on its own**, not all at once:

1. **Move Postgres to RDS.** Create an `db.t4g.small` Postgres 16 instance, set `DATABASE_URL` in `.env.prod` to it, remove the `postgres` service from `docker-compose.prod.yml`, redeploy. RDS handles backups, point-in-time recovery, failover. Roughly $25–40/month.
2. **Move Redis to ElastiCache.** `cache.t4g.micro` is enough until you have thousands of concurrent users. Point `REDIS_URL` at it.
3. **Put EC2 behind an ALB.** Health checks on `/api/health/ready`. This unlocks zero-downtime deploys (rolling) and TLS termination at the load balancer (drop certbot).
4. **Run the API on multiple instances.** With Postgres and Redis externalised the API is stateless — scale to 2+ EC2 instances behind the ALB. Use an ASG.
5. **Optional: ECS/Fargate.** If you don't want to manage EC2 hosts at all, port the same Docker images to an ECS task definition. The Dockerfiles in this repo are already ECS-ready.

Don't do any of this on day one. The single-VM deploy is the right call until you have actual traffic that needs it.
