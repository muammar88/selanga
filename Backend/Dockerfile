FROM node:20.20-bookworm-slim

ARG BUILD_REVISION=unknown
LABEL org.opencontainers.image.revision=$BUILD_REVISION

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates git openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY Backend/package*.json ./
RUN npm ci

COPY Backend/nest-cli.json Backend/tsconfig.json Backend/tsconfig.build.json Backend/tsconfig.navigation.json Backend/prisma.config.ts ./
COPY Backend/prisma ./prisma

ARG DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build
ENV DATABASE_URL=$DATABASE_URL
RUN npx prisma generate

COPY Backend/src ./src
COPY Backend/scripts/sync-production-navigation.ts ./scripts/
COPY Backend/seeds ./seeds
RUN npm run build \
    && npx tsc -p tsconfig.navigation.json \
    && npm prune --omit=dev \
    && npm install --omit=dev --no-save prisma@6.19.2

COPY Mobile /app/Mobile

RUN groupadd --gid 10001 selanga \
    && useradd --uid 10001 --gid 10001 --create-home --shell /usr/sbin/nologin selanga \
    && mkdir -p /app/uploads /app/private-storage /app/private-uploads \
    && chown -R 10001:10001 /app /app/private-storage /app/private-uploads \
    && chmod -R a-w /app/Mobile

ENV NODE_ENV=production \
    PRIVATE_STORAGE_ROOT=/app/private-storage \
    MOBILE_SOURCE_ROOT=/app/Mobile \
    SOURCE_REVISION=$BUILD_REVISION

EXPOSE 3000
CMD ["node", "dist/main"]
