# syntax=docker/dockerfile:1.6
# Build context: project root (so we can COPY both backend/ and shared/).
#
# ---- deps ----
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY backend/package.json backend/package-lock.json* ./
RUN npm ci

# ---- builder ----
FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY --from=deps /app/node_modules ./node_modules
COPY backend ./
# Inline the shared types into the app's expected location so tsc resolves @shared/*.
COPY shared ./src/_shared
RUN npx prisma generate
RUN npm run build

# ---- runtime ----
FROM node:20-alpine AS runner
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl tini && \
    addgroup -g 1001 -S nodejs && \
    adduser -u 1001 -S pipnova -G nodejs
ENV NODE_ENV=production
ENV PORT=4000

COPY --from=builder --chown=pipnova:nodejs /app/dist ./dist
COPY --from=builder --chown=pipnova:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=pipnova:nodejs /app/prisma ./prisma
COPY --from=builder --chown=pipnova:nodejs /app/package.json ./package.json

USER pipnova
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]
