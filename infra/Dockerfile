# Two small images from one file:
#   docker build -f infra/Dockerfile --target web .
#   docker build -f infra/Dockerfile --target guardian .

FROM node:24-slim AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 TURBO_TELEMETRY_DISABLED=1
WORKDIR /repo
RUN corepack enable

# The store only depends on the lockfile, so it is downloaded again only when that changes
FROM base AS source
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm fetch
COPY . .

FROM source AS build
RUN pnpm install --frozen-lockfile --offline --ignore-scripts
RUN pnpm exec turbo run build

# The guardian runs its TypeScript as it is. It only needs its own dependencies
FROM source AS guardian-files
RUN pnpm install --frozen-lockfile --offline --ignore-scripts --prod --filter @bpaz/guardian...
COPY --from=build /repo/packages/content/generated packages/content/generated

FROM node:24-slim AS web
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.output ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD ["node", "-e", "fetch('http://localhost:3000/es').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server/index.mjs"]

FROM node:24-slim AS guardian
ENV NODE_ENV=production PORT=3001 DATABASE_FILE=/data/guardian.sqlite
WORKDIR /repo
RUN mkdir /data && chown node:node /data
COPY --from=guardian-files --chown=node:node /repo/node_modules node_modules
COPY --from=guardian-files --chown=node:node /repo/packages packages
COPY --from=guardian-files --chown=node:node /repo/apps/guardian apps/guardian
USER node
VOLUME /data
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD ["node", "-e", "fetch('http://localhost:3001/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/guardian/src/server.ts"]
