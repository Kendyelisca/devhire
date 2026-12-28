FROM node:24-bookworm-slim AS base

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        openssl \
    && rm -rf /var/lib/apt/lists/*


FROM base AS build

COPY package.json package-lock.json ./

RUN npm ci

COPY prisma ./prisma
COPY prisma.config.ts ./

RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
    ./node_modules/.bin/prisma generate

COPY src ./src
COPY scripts ./scripts


FROM build AS migration

ENV NODE_ENV=production

USER node

CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]


FROM build AS production-dependencies

RUN npm prune --omit=dev


FROM base AS production

ENV NODE_ENV=production
ENV PORT=5000

COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/generated ./generated
COPY --from=build --chown=node:node /app/src ./src

RUN mkdir -p /app/uploads/cvs \
    && chown -R node:node /app/uploads \
    && chmod 700 /app/uploads /app/uploads/cvs

USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:5000/api/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

STOPSIGNAL SIGTERM

CMD ["node", "--experimental-strip-types", "src/server.js"]
