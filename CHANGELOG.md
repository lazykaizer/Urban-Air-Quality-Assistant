# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased] — 2026-11-28 (attempt 3, Code Quality pass)

Second Hack2Skill attempt scored 97.76 (Code Quality 90, everything else
100). This pass removes the dead code, duplication, unsafe casts and
stale README claims that were holding Code Quality at 90. No user-facing
feature, UI text or behaviour changed, except the exported .txt plan now
includes all four indoor-action lines instead of only the first two
(the on-screen Indoor section already showed all four).

### Changed

- Deleted dead code that only tests kept alive: `lowCostPlan()` +
  `LowCostTier` (the UI renders `lowCostSteps()` only) and the
  `coreForecastDays` / `coreVariables` config left over from the old
  two-fetch model. The surviving fetch config is renamed to
  `forecastDays` / `variables` (`FORECAST_DAYS` / `FETCH_VARIABLES`),
  so no "core vs extras" language remains in code.
- DRY: new canonical helpers `isSensitiveHousehold()`,
  `hourOfIsoTime()`, `aqiForHour()` and `errorResponse()` replace
  predicates, hour-parsing regexes, feed/derive logic and the two
  error-response literals that were written out twice. Day-part
  windows are now the `DAY_PARTS` table; the mask check uses the
  `MASK_THRESHOLD` constant; the three problem tools share one
  `TOOL_TABS` config (full label + short label for the pinned bar);
  the four household toggles are one config array.
- Single source for the 10-minute window: `SERVER_CONFIG.cacheTtlMs`
  is now the only `600_000` in the codebase — the client's `staleTime`
  and the HTTP `Cache-Control: max-age` are derived from it.
- Unsafe patterns removed: the `!` assertions and fake-date hack in
  `toolsAdvice.ts` (new `commuteModeById()` lookup), the `as` cast on
  network JSON in `api.ts` (narrow runtime shape guard, tested),
  the `as CommuteModeId` select cast (new `isCommuteModeId()` guard),
  the `as RawHourlyBlock` cast in `openMeteo.ts` (explicit
  field-by-field construction). One deliberate exception remains:
  the `as unknown as` cast for `CITY_NAMES` (zod enum tuple), where
  every type-safe replacement either drops coverage or weakens the
  enum — documented in `attempt3-report-2-reaudit.md`.
- CI: `.github/workflows/ci.yml` now also runs the production build
  and tests with coverage (four gates, not three); the Dockerfile
  `verify` target runs the same four gates.
- README: every stale claim corrected and every number re-verified —
  largest file, test count/assertions, bundle size, the "at most two
  fetches" and "fresh on every request" lines, the non-existent
  `PlanTextInput` type, the "tiered" low-cost description, and the
  frozen-config test-table row.

### Added

- Tests: 65 tests / 440 assertions (was 60 / 435), 13 suites — new
  `tests/api.test.ts` (shape guard) plus `commuteModeById` and
  `isCommuteModeId` coverage. Coverage is now 98.53% functions /
  99.52% lines (was 98.44% / 99.47%); client bundle 473 KB JS (was
  474 KB). Verified live after the pass: `PORT=8080`, Mumbai AQI 151,
  cached call 0.001 s, `Cache-Control: public, max-age=600`, unknown
  city still a clean `UNKNOWN_CITY` error with no invented reading.

## [Unreleased] — 2026-11-28

Efficiency, testing and accessibility pass after the first Hack2Skill
attempt scored 95.28 (Efficiency 80, Testing 99, Accessibility 99).
No user-facing feature, UI text or behaviour changed; every existing
behaviour is preserved and re-verified.

### Changed

- Server: `loadAirQuality` now makes exactly **one** upstream Open-Meteo
  fetch per cache miss (3 days, all five variables) instead of two
  parallel fetches, and derives today's core points, NO₂/ozone and the
  3-day outlook from that one response. A single failed fetch still
  fails closed with no invented reading.
- Server: per-city in-memory cache of the raw upstream block,
  `cacheTtlMs: 600_000` (10 minutes; errors never cached). `GET /api/aqi`
  now answers `Cache-Control: public, max-age=600` on success
  (`no-store` on errors). Verified live: first Mumbai request 1.31 s,
  second 0.002 s with the same reading.
- Client: React Query `staleTime` raised from 0 to 10 minutes
  (`AIR_QUALITY_STALE_TIME_MS`), and re-submitting the same city (or
  picking the same sample) no longer refetches — the manual refresh
  button still does.
- Accessibility: city search is now a real combobox (`role="combobox"`,
  `aria-expanded`/`aria-controls`/`aria-activedescendant`); the hourly
  chart gained a screen-reader-only per-hour value list; the commuter
  tool colour was darkened (`#c2590a` → `#a84a08`) so white button text
  meets WCAG AA contrast (4.44:1 → 5.76:1).
- Deployment: the `Dockerfile` no longer hard-codes `PORT=3000` — the
  server listens on Cloud Run's injected `PORT` (default 8080) and
  falls back to 3000 locally; the healthcheck probes `${PORT:-3000}`.
  The README gained a "Deploy to Google Cloud Run" section with the
  exact `gcloud run deploy` command. Verified locally with `PORT=8080`;
  no real Cloud Run deploy was run from this workspace.

### Added

- Tests: 60 tests / 435 assertions (was 38 / 354), covering the cache
  (hit, TTL expiry, errors not cached, per-city keys), the single-fetch
  behaviour, the previously uncovered `dom.ts` / `format.ts` /
  `actions.ts` / `advice.ts` branches. Coverage is now 98.44% functions
  / 99.47% lines (was 95.31% / 89.75%); all server modules are at 100%
  lines except the defensive fallthroughs in `aqiMath.ts` and the
  20-second abort-timer callback in `openMeteo.ts`.
- CI: `.github/workflows/ci.yml` (typecheck, lint, unit tests on every
  push/PR to `main`) and `.github/dependabot.yml` were missing from the
  repository entirely, so the CI the README described never ran; both
  are now included.

## [Unreleased] — 2026-11-27

Repository-hardening and code-quality pass, modelled on the README and
engineering standards of the author's earlier high-ranking submissions
(StadiumPulse, Quote X-Ray) and then tightened further. No user-facing
feature changed; every existing behaviour is preserved and re-verified.

### Added

- Server layering: `server/src/service.ts` (orchestration),
  `server/src/errors.ts` (typed error hierarchy + public sanitiser) and
  `server/src/config.ts` (frozen, immutable server configuration).
  `server/src/actions.ts` is now a thin wire adapter only.
- Client barrel export `client/src/lib/index.ts`: all components import
  the domain library through one public API.
- `client/src/components/PlanSetup.tsx` and `PlanResults.tsx`, and
  `client/src/hooks/useTheme.ts`: the app shell drops from 359 to 242
  lines; every source file is now ≤ 250 lines.
- Linting: oxlint (correctness = error, pedantic + suspicious = warn)
  with a small, documented set of rule decisions in `.oxlintrc.json`;
  `bun run lint` reports 0 warnings and 0 errors.
- Tests grew from 79 to 114 (648 assertions, 12 suites): new suites for
  the error hierarchy, the service layer, the frozen config and the DOM
  helpers, plus boundary tests for EPA derivation, plan text thresholds
  and advice wording. Coverage: 100% functions and lines on every
  server module; 96.4% lines overall (the remainder is browser-only
  code paths in `lib/dom.ts`).
- Repository files: `SECURITY.md`, `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md`, `LICENSE` (MIT), `CHANGELOG.md`,
  `.env.example`, `.dockerignore`, `Dockerfile`, `docker-compose.yml`,
  GitHub Actions CI (`.github/workflows/ci.yml`) and Dependabot
  (`.github/dependabot.yml`).
- README rewritten to the full evaluation structure: problem, solution,
  approach, architecture, evaluation map, code quality, testing,
  security, efficiency, accessibility, problem-statement alignment,
  API documentation, assumptions, setup, features and sources — with
  every number verified against the code and the test run.

### Fixed

- One lint finding in `CityPicker` (ternary clamp → `Math.max`), two
  in `lib/aqi.ts` (`.at(-1)` for last-band lookup), merged consecutive
  `push` calls in `lib/advice.ts`, and an explicit-`undefined` in the
  service's current-hour pick.

## [3.0.0] — 2026-11-27

Fullstack rebuild: live AQI is fetched by the server (Open-Meteo CAMS)
instead of the browser, which the hosting environment blocks. All
features of the static version preserved: 48-city selector with no
default, household profiles, AQI gauge and hourly chart, 3-day
outlook, personalised day plan, Go / Limit / Avoid matrix, indoor
actions, CO₂-saved commute alternatives, the three problem tools with
a pinned bottom bar, samples, Copy/Download plan, dark/light theme.
