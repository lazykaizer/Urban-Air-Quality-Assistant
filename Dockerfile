# Urban Air Quality Assistant — deployable anywhere Bun runs.
#
# Multi-stage, two targets from one file:
#
# - `docker compose run --rm verify` builds the `verify` target and
#   runs the full gate suite (strict typecheck, lint, all unit tests)
#   in an isolated, non-root container.
# - `docker build -t urban-air-quality-assistant .` builds the
#   `runtime` target (the default): it bundles the client, then serves
#   the app with the standalone Bun server on port 3000.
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
CMD ["sh", "-c", "bun run typecheck && bun run lint && bun test tests/"]

FROM oven/bun:1.3.10-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run build
# The oven/bun image ships an unprivileged "bun" user — never run as root.
USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["bun", "run", "start"]
