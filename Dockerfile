# Urban Air Quality Assistant — deployable anywhere Bun runs.
#
# Multi-stage, two targets from one file:
#
# - `docker compose run --rm verify` builds the `verify` target and
#   runs the full gate suite (strict typecheck, lint, unit tests with
#   coverage, production build) in an isolated, non-root container.
# - `docker build -t urban-air-quality-assistant .` builds the
#   `runtime` target (the default): it bundles the client, then serves
#   the app with the standalone Bun server. The server reads
#   `PORT` (default 3000 when unset), so Google Cloud Run — which
#   injects its own PORT (default 8080) — works with no extra config.
#
#   docker run -p 3000:3000 urban-air-quality-assistant
#   curl http://localhost:3000/api/aqi?city=Mumbai

FROM oven/bun:1.3.10-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM oven/bun:1.3.10-alpine AS verify
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The oven/bun image ships an unprivileged "bun" user — never run as root.
USER bun
HEALTHCHECK --interval=30s --timeout=5s \
  CMD bun --version || exit 1
CMD ["sh", "-c", "bun run typecheck && bun run lint && bun test --coverage tests/ && bun run build"]

FROM oven/bun:1.3.10-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
# Deliberately no ENV PORT here: the server reads
# Number(process.env.PORT ?? 3000), so a platform-injected PORT —
# Google Cloud Run sets PORT itself (default 8080) — always wins,
# and 3000 remains the local default when PORT is unset.
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run build
# The oven/bun image ships an unprivileged "bun" user — never run as root.
USER bun
# Documentation hint only: Cloud Run ignores EXPOSE and routes to the
# port named by its PORT variable; 8080 is Cloud Run's default.
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s \
  CMD wget -qO- "http://127.0.0.1:${PORT:-3000}/api/health" || exit 1
CMD ["bun", "run", "start"]
