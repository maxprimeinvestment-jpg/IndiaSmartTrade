# IndiaSmartTrade — Client Intake Checklist

Things to collect from the client before production deploy. Group by urgency.

---

## P0 — Blocking deploy (need before launch)

### Brand & domain
- [x] **Domain name** — `indiasmarttrade.com` (confirmed)
- [ ] **Logo files** — SVG preferred. Need:
  - Square version (for favicon, app icon)
  - Horizontal version (for header/nav)
  - Monochrome version (for emails)
- [ ] **Favicon** — 32×32 PNG and ICO
- [ ] **Brand colours** — primary, secondary, success (bull green), danger (bear red). Hex codes.
- [x] **Product name confirmation** — "IndiaSmartTrade" (rebranded from PipNova)
- [ ] **Tagline / strapline** — one-liner for landing page (e.g. "Practice forex trading with live prices, zero risk")

### Legal entity info
- [ ] **Registered company name** — full legal name (e.g. "IndiaSmartTrade Technologies Pvt Ltd")
- [ ] **Company registration number** (CIN if Indian Pvt Ltd)
- [ ] **GSTIN** (if GST-registered)
- [ ] **PAN** (for invoicing)
- [ ] **Registered address** — full address with PIN code, country
- [ ] **Director / founder names** — needed for ToS, Privacy Policy

### Contact / support
- [ ] **Support email** — where user "support@" forwards go (e.g. founder's gmail)
- [ ] **Grievance officer name + email** — **legally required in India** under IT Rules 2021
- [ ] **Phone number for support** (optional but useful)
- [ ] **Office hours for support** — for the help-page copy

### Production admin account
- [ ] **Admin email address** — who gets the SUPER_ADMIN login
- [ ] **Admin name** — for display in audit logs
- [ ] **Initial admin password** (or let client set it after first login)

### Money flow (deposits/withdrawals)
- [ ] **Bank accounts that receive user deposits** — at least one, ideally 2-3 for redundancy:
  - Account name
  - Account number
  - IFSC code
  - Bank name
  - Branch
  - Account type (current/savings)
- [ ] **UPI IDs** for deposits (Indian users prefer UPI over bank transfer)
- [ ] **Withdrawal processing policy** — when do you process withdrawals? Same-day / next-business-day / 24h?
- [ ] **Minimum deposit amount** (currently no minimum in code — should there be?)
- [ ] **Minimum withdrawal amount**
- [ ] **Maximum withdrawal per transaction / per day** (anti-fraud)

### Legal pages — text or budget for lawyer
- [ ] **Terms of Service** — either client provides draft, or budget for a lawyer (~₹15-30k one-time)
- [ ] **Privacy Policy** — same
- [ ] **Risk disclaimer** — explicit: SIMULATION, NO REAL MONEY (or if real money — full SEBI compliance, much more)
- [ ] **Refund policy** — if any deposits are refundable
- [ ] **Cancellation / account-deletion policy**

---

## P1 — Needed soon after launch (within first week)

### Marketing copy
- [ ] **Landing page hero text** — headline + subhead + CTA
- [ ] **About page** — company story, mission
- [ ] **Help / FAQ content** — 10-15 common questions
- [ ] **Welcome email subject + body** (currently uses generic copy)
- [ ] **Email signature / footer** — company name, address, unsubscribe link

### Operational
- [ ] **Initial deposit amount per new user** — currently 0; many sims start users with ₹10,000 demo balance. Confirm.
- [ ] **Leverage limits** — current max is 400x. Client may want to cap at 100x for retail / 50x for new accounts.
- [ ] **Allowed instruments** — full list of 29 symbols (12 global + 17 Indian) is enabled by default. Client may want to hide some.
- [ ] **Default account currency** — currently INR-only. Confirm or expand.
- [ ] **Mandatory KYC?** — if real-money or SEBI-bound, need KYC docs upload + admin review (schema exists, UI doesn't)

---

## P2 — Nice to have, not blocking

- [ ] **Social media handles** (for footer + meta tags)
- [ ] **Press kit** (logo variations + screenshots) if doing outreach
- [ ] **Referral / promo policy** (if running campaigns)
- [ ] **Twelve Data paid plan** — if client wants stable live forex (current free tier WS keeps dropping). Cost ~$29/mo.
- [ ] **Postmark / SES SMTP** — if scaling past Resend's 3000/month free tier

---

## Accounts the client must own (NOT you)

Critical: these should be in the client's name with the client paying. You get IAM/team access.

- [ ] **AWS account** — billing on client's card
- [ ] **Domain registrar account** — domain owned by client
- [ ] **Resend account** — billing on client's card if upgrading from free tier
- [ ] **Sentry account** — same
- [ ] **Cloudflare account** — same
- [ ] **Twelve Data account** — same (if upgrading to paid)
- [ ] **Cloudinary account** — same (if using for uploads)

You should be **invited as a team member** to each, with admin permissions. When the engagement ends, the client revokes your access and the services keep running under their billing.

This avoids the common nightmare of: "We need to update DNS but the developer who set it up has left and we don't have access."

---

## Money / budget approval

Get explicit sign-off on:

- [ ] **Domain** — ₹800-1500/year
- [ ] **AWS infrastructure** — ~₹2500/mo (soft launch) → ~₹7000/mo (real launch)
- [ ] **Email** — free up to 3000/mo, then ~$20/mo (Resend Pro)
- [ ] **SSL** — free (Let's Encrypt)
- [ ] **Sentry** — free up to 5k errors/mo
- [ ] **Uptime monitoring** — free
- [ ] **Legal counsel** — ₹15-50k one-time for ToS + Privacy Policy
- [ ] **Logo / branding** — if not already designed, ₹5-30k

Soft-launch total first year: **~₹50,000-1,00,000** including everything.

---

## Sign-off needed before deploy

- [ ] Final UI screens reviewed and approved
- [ ] Test signup flow with client's own email
- [ ] Test deposit + withdraw flow end-to-end
- [ ] Legal pages reviewed and approved
- [ ] Brand assets approved
- [ ] Bank account details verified (client transfers ₹1 to confirm)
- [ ] Admin account credentials handed off to client
- [ ] Client has access to all third-party accounts (AWS, Resend, etc.)
- [ ] **Written sign-off to go live**

---

## What you can decide WITHOUT the client

These are technical, not business — don't bother them:
- AWS region (default: `ap-south-1` Mumbai for Indian users)
- EC2 instance type (default: `t3.small`)
- Postgres version (16)
- Redis version (7)
- Code architecture decisions
- Library choices

Bring them in for:
- Anything user-visible (copy, layout, flows)
- Anything money-related (limits, fees, schedules)
- Anything legal (ToS, Privacy, KYC)
- Anything they have to pay for (infra, services, third-party tools)
