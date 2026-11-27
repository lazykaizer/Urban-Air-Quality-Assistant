# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
