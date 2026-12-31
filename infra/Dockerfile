# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# check=error=true

# One image with everything: the website, Jen and a door for both. See docs/contributing/deployment.md

# --- Everything needed to build ---------------------------------------------------------------
FROM --platform=$BUILDPLATFORM node:26.15.1-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS build
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 DO_NOT_TRACK=1 TURBO_TELEMETRY_DISABLED=1
WORKDIR /repo
# Since Node 25, Corepack does not come with Node. It reads the version of pnpm from package.json.
# And an empty folder with the right owner, for the volume of the assistant
RUN npm install --global corepack@0.37.0 && corepack enable && mkdir /data

# Packages are downloaded again only when the lockfile changes
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm fetch

COPY . .
RUN pnpm install --frozen-lockfile --offline --ignore-scripts && pnpm exec turbo run build

# --- What runs: Node.js, without a shell or a package manager ---------------------------------
FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661 AS runtime
# Mastra tells its authors how it is used, unless it is told not to. What happens here stays here
ENV NODE_ENV=production DO_NOT_TRACK=1 MASTRA_TELEMETRY_DISABLED=1
WORKDIR /app

LABEL org.opencontainers.image.title="bpaz.dev" \
      org.opencontainers.image.description="The site of Borja Paz: a website that turns into Galicia, and Jen" \
      org.opencontainers.image.authors="Borja Paz (https://bpaz.dev)" \
      org.opencontainers.image.url="https://bpaz.dev" \
      org.opencontainers.image.source="https://github.com/borjapazr/bpaz.dev" \
      org.opencontainers.image.documentation="https://github.com/borjapazr/bpaz.dev/blob/main/docs/contributing/deployment.md" \
      org.opencontainers.image.licenses="MIT"
ENV PORT=3000 DATABASE_FILE=/data/assistant.sqlite
COPY --from=build /repo/apps/web/.output ./web
COPY --from=build /repo/apps/assistant/dist ./assistant
COPY infra/start.mjs ./
COPY --from=build --chown=nonroot:nonroot /data /data
VOLUME /data
EXPOSE 3000
# Both have to answer
HEALTHCHECK --interval=30s --timeout=4s --start-period=10s --start-interval=1s \
  CMD ["/nodejs/bin/node", "-e", "const at = 'http://localhost:' + process.env.PORT; Promise.all(['/es', '/api/health'].map((path) => fetch(at + path))).then((all) => process.exit(all.every(({ ok }) => ok) ? 0 : 1), () => process.exit(1))"]
CMD ["start.mjs"]
