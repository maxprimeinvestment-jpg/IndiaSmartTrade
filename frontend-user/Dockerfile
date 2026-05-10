# syntax=docker/dockerfile:1.6
# Build context: project root (so we can COPY shared/).
#
# ---- deps ----
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY frontend-user/package.json frontend-user/package-lock.json* ./
RUN npm ci

# ---- builder ----
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY frontend-user ./
COPY shared ./src/_shared
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---- runtime ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3010
ENV HOSTNAME=0.0.0.0
RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S pipnova -G nodejs
RUN apk add --no-cache tini

COPY --from=builder --chown=pipnova:nodejs /app/public ./public
COPY --from=builder --chown=pipnova:nodejs /app/.next/standalone ./
COPY --from=builder --chown=pipnova:nodejs /app/.next/static ./.next/static

USER pipnova
EXPOSE 3010
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server.js"]
