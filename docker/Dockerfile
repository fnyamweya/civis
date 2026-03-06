# syntax=docker/dockerfile:1

# ============================================
# Base stage
# ============================================
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
RUN apk add --no-cache curl
WORKDIR /app

# ============================================
# Dependencies stage
# ============================================
FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/kernel/package.json ./packages/kernel/
COPY packages/contracts/package.json ./packages/contracts/
COPY packages/event-sourcing/package.json ./packages/event-sourcing/
COPY packages/testing/package.json ./packages/testing/
COPY modules/tenant/package.json ./modules/tenant/
COPY modules/iam/package.json ./modules/iam/
COPY modules/audit/package.json ./modules/audit/
COPY apps/api/package.json ./apps/api/
COPY apps/worker/package.json ./apps/worker/
COPY apps/cli/package.json ./apps/cli/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

# ============================================
# Builder stage
# ============================================
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/*/node_modules ./packages/
COPY --from=deps /app/modules/*/node_modules ./modules/
COPY --from=deps /app/apps/*/node_modules ./apps/
COPY . .
RUN mkdir -p build
ARG GIT_SHA
ARG BUILD_ID
ARG GIT_BRANCH
ARG RELEASE_CHANNEL=stable
ARG BUILT_AT
RUN GIT_SHA=$GIT_SHA \
  BUILD_ID=$BUILD_ID \
  GIT_BRANCH=$GIT_BRANCH \
  RELEASE_CHANNEL=$RELEASE_CHANNEL \
  BUILT_AT=$BUILT_AT \
  pnpm run version:generate
RUN pnpm run build

# ============================================
# Production stage - API
# ============================================
FROM base AS api
ENV NODE_ENV=production
ARG APP_VERSION
ARG GIT_SHA
ARG BUILD_ID
ARG BUILT_AT
ARG SOURCE_REPO
LABEL org.opencontainers.image.version=$APP_VERSION \
  org.opencontainers.image.revision=$GIT_SHA \
  org.opencontainers.image.created=$BUILT_AT \
  org.opencontainers.image.source=$SOURCE_REPO
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/*/dist ./packages/
COPY --from=builder /app/modules/*/dist ./modules/
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/build/version.json ./build/version.json
COPY docker/scripts/healthcheck.sh /usr/local/bin/healthcheck.sh
RUN chmod +x /usr/local/bin/healthcheck.sh

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD /usr/local/bin/healthcheck.sh

CMD ["node", "apps/api/dist/index.js"]

# ============================================
# Production stage - Worker
# ============================================
FROM base AS worker
ENV NODE_ENV=production
ARG APP_VERSION
ARG GIT_SHA
ARG BUILD_ID
ARG BUILT_AT
ARG SOURCE_REPO
LABEL org.opencontainers.image.version=$APP_VERSION \
  org.opencontainers.image.revision=$GIT_SHA \
  org.opencontainers.image.created=$BUILT_AT \
  org.opencontainers.image.source=$SOURCE_REPO
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/*/dist ./packages/
COPY --from=builder /app/modules/*/dist ./modules/
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist
COPY --from=builder /app/apps/worker/package.json ./apps/worker/
COPY --from=builder /app/build/version.json ./build/version.json

USER node
CMD ["node", "apps/worker/dist/index.js"]
