# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# check=error=true

# Two images from one file: `--target web` and `--target assistant`

# --- Everything needed to build ---------------------------------------------------------------
FROM node:24.24.0-trixie-slim@sha256:fc3d17e5f2086c620cceb5410af6a7b1e44e6e3079865fbd991101784c896fe6 AS build
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 DO_NOT_TRACK=1 TURBO_TELEMETRY_DISABLED=1
WORKDIR /repo
# An empty folder with the right owner, for the volume of the assistant
RUN corepack enable && mkdir /data

# Packages are downloaded again only when the lockfile changes
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm fetch

COPY . .
RUN pnpm install --frozen-lockfile --offline --ignore-scripts && pnpm exec turbo run build

# --- What runs: Node.js, without a shell or a package manager ---------------------------------
FROM gcr.io/distroless/nodejs24-debian13:nonroot@sha256:5fdb66b60fd1637afb585b529db7d4a3c58df77d6deecae93e6fb918844497fe AS runtime
LABEL org.opencontainers.image.source="https://github.com/borjapazr/bpaz.dev" \
      org.opencontainers.image.licenses="MIT"
ENV NODE_ENV=production
WORKDIR /app

# --- The website ------------------------------------------------------------------------------
FROM runtime AS web
LABEL org.opencontainers.image.description="bpaz.dev, the website"
ENV PORT=3000
COPY --from=build /repo/apps/web/.output ./
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --start-interval=1s \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://localhost:3000/es').then(({ ok }) => process.exit(ok ? 0 : 1), () => process.exit(1))"]
CMD ["server/index.mjs"]

# --- The assistant ----------------------------------------------------------------------------
FROM runtime AS assistant
LABEL org.opencontainers.image.description="Jen, the assistant of bpaz.dev"
ENV PORT=3001 DATABASE_FILE=/data/assistant.sqlite
COPY --from=build /repo/apps/assistant/dist ./
COPY --from=build --chown=nonroot:nonroot /data /data
VOLUME /data
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --start-interval=1s \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://localhost:3001/api/health').then(({ ok }) => process.exit(ok ? 0 : 1), () => process.exit(1))"]
CMD ["main.mjs"]
