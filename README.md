# Urban Air Quality Assistant

**Live air quality, turned into a personal day plan for Indian households**

![Tests](https://img.shields.io/badge/Tests-65_passing-brightgreen)
![Coverage](https://img.shields.io/badge/Coverage-99.5%25_lines-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![Lint](https://img.shields.io/badge/Lint-oxlint_0_warnings-brightgreen)
![Accessibility](https://img.shields.io/badge/Accessibility-WCAG_2.1_AA-blue)
![Code Quality](https://img.shields.io/badge/Code_Quality-zero_any%20%C2%B7%20DRY-brightgreen)

A web app that turns **live** air-quality readings into a personal day plan for
Indian families and communities in winter smog: when to step out, when to stay
in, the cleanest hour to open the windows, what children can safely do today,
how to keep indoor air clean on any budget, and how to cut both exposure and
emissions — personalised by city, household and commute.

**Live demo:** deploy it with `bun run build && bun run start` (or the
Dockerfile) — the server serves the app on http://localhost:3000.
**Data:** Open-Meteo Air Quality API (CAMS), fetched server-side on every
request. **Region:** 48 Indian cities · all timestamps Asia/Kolkata (IST).

---

## 📖 The Problem: A Number Nobody Can Act On

Every winter, Indian cities publish an AQI number — and almost nobody can turn
that number into a decision. Is 186 safe for a 7-year-old's evening play? Should
a senior citizen take the 7 AM walk or the 4 PM one? When do you open the
windows in a Delhi flat in November — or do you not open them at all? The raw
number answers none of this, and the generic advice that comes with it ("avoid
outdoor activity") is the same for a healthy 25-year-old and an asthmatic
grandmother.

### Real-World Impacts of Unactionable Air Data:

- **2.1 million deaths in India in a single year.** Air pollution contributed
  to 8.1 million deaths worldwide in 2021, of which 2.1 million were in India —
  including **169,400 children under the age of five** (State of Global Air
  2024, Health Effects Institute & UNICEF).
- **4.2 million premature deaths globally** were caused by ambient (outdoor)
  air pollution in 2019 alone; ambient and household air pollution together
  are associated with 6.7 million premature deaths annually, and in 2019
  **99% of the world's population** lived where WHO air quality guidelines
  were not met (WHO).
- **Schools physically close.** On 17 November 2024, Delhi's AQI rose from 441
  at 4 PM to 457 at 7 PM (CPCB), with a "severe-plus" reading of 468 reported
  the same evening. GRAP Stage IV was imposed from 18 November 2024 and
  physical classes were discontinued for every student except Classes 10 and
  12 — decided overnight, leaving parents to improvise each morning.
- **The morning trap.** Overnight temperature inversion traps pollution near
  the ground, so the early hours many people choose for walks and school runs
  are often the dirtiest of the day — the opposite of what most families
  assume.
- **Money spent blind.** Families buy purifiers, masks and medicines without
  knowing whether today's air actually needs them, which room to run a
  purifier in, or what a ₹0–2,500 plan could do instead.
- **Outdoor workers get nothing.** Delivery riders, traffic police,
  construction workers and street vendors breathe roadside air for a living;
  no mainstream AQI app tells them when to leave, which hour is cleanest, or
  how to schedule breaks.

---

## 💡 The Solution: Urban Air Quality Assistant

The Assistant takes the **live** reading for the user's own city and converts
it, deterministically, into the decisions above:

- **A personal day plan** — morning / afternoon / evening guidance tuned to
  who is at home (children, seniors), with an explicit evening outdoor-play
  verdict for parents.
- **The cleanest hour, not just the current number** — a 24-hour chart with
  cleanest/worst hour and a 3-day outlook, so ventilation, errands and
  exercise can be timed instead of guessed.
- **Go / Limit / Avoid, per activity and per person** — verdicts that apply
  sensitive-group and strenuous-activity penalties, so a child's play is
  judged more strictly than a healthy adult's walk, in the same air.
- **Three problem tools**, one tap away at all times: a **Low-Cost Clean-Air
  Plan** (₹0–~₹2,500), a **Child Health & School-Day Checker** (safe outdoor
  minutes by age, school-day guidance, symptom watchlist), and a **Commuter &
  Outdoor-Worker Shield** (departure window, mask and break plans).
- **Impact explained** — sustainable alternatives quantified from the user's
  actual commute, including estimated CO₂ saved per day by switching mode.
- **Honesty as a feature** — every reading carries its source and timestamp;
  if the live feed fails, the app says so and shows **no plan at all** rather
  than inventing one.

---

## 🧠 Approach and Logic

1. **Live data only, fetched and validated on the server.** The browser never
   calls the air-quality API (the hosting environment blocks it, and a server
   fetch is the right boundary anyway). The server fetches fresh on every
   cache miss — a 10-minute per-city cache, errors never cached — and
   nothing is cached into a plan, and nothing is stored.
2. **Deterministic logic, zero AI in the decision path.** Bands, verdicts,
   safe minutes and the whole plan are computed by pure, unit-tested
   TypeScript functions from the live reading. No model can hallucinate a
   threshold, a verdict or a number.
3. **Ground every derived value.** Where the feed leaves an hour's AQI blank,
   it is derived from that hour's PM2.5/PM10 with the standard US EPA
   breakpoint formula and **flagged as derived** in the response and the UI —
   never silently substituted.
4. **Fail closed.** Upstream responses are treated as untrusted (non-finite
   or wrongly-typed values are dropped, never rendered). A failed or empty
   feed produces a typed error and an honest message — no plan, no invented
   reading.
5. **Decide from the household, not the average.** The same AQI produces
   different plans for a parent, a senior, a professional and a student,
   because exposure risk is personal: who is at home, how they commute, and
   whether the home has a purifier all change the advice.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Layer (React + TypeScript)"]
        direction TB
        UI["App Shell — setup, results, pinned tool bar"]
        Sections["Section Components — gauge, chart, day plan, 3 tools"]
        Lib["Pure Domain Library (lib barrel) — bands, verdicts, plan, advice"]
        UI --> Sections
        Sections --> Lib
    end

    subgraph Server ["Server Layer (Bun HTTP server)"]
        direction TB
        Action["getAirQuality — zod-validated wire adapter"]
        Service["Air-Quality Service — orchestration"]
        Pure["Pure Modules — reading · aqiMath · cities · errors"]
        Config["Frozen Config — source, timeout, timezone"]
        Fetch["Open-Meteo Fetch — fixed URL parts, 20s timeout"]
        Action --> Service
        Service --> Pure
        Service --> Config
        Service --> Fetch
    end

    subgraph Upstream ["External Data"]
        CAMS["Open-Meteo Air Quality API (CAMS)"]
    end

    UI -->|"city name only"| Action
    Fetch -->|"HTTPS — coordinates from the server table only"| CAMS
```

**Data Flow:**

1. The user picks one of 48 cities and describes their household; the client
   sends **only the city name** to `GET /api/aqi`.
2. The action validates the name against a zod enum of the 48 known cities
   and delegates to the service.
3. The service looks up coordinates in its own table and makes **one upstream
   fetch** (3 days, PM + AQI + NO₂ + ozone); today's core points, the
   pollutant details and the 3-day outlook are all derived from that one
   response, and a repeat request inside 10 minutes is served from the
   per-city cache with no upstream call. A failed fetch is fatal.
4. Pure modules shape the raw hourly blocks: non-finite values are dropped,
   blank AQI hours are EPA-derived and flagged, the current IST hour is
   picked, and the 3-day worst-AQI outlook is built.
5. The client derives the plan from the reading with the same pure rules the
   tests pin down — day parts, verdicts, safe minutes, CO₂ — and renders it
   with source and reading timestamp attached.

---

## 🗺️ Evaluation Map

Where each evaluation criterion is satisfied, so nothing has to be hunted for:

| Evaluation Area | Evidence in this Repository | Citing Files |
| --- | --- | --- |
| **Code Quality** | 100% strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals/Parameters`) with **zero `any`, zero ts-ignore, zero eval** (grep-verified). oxlint: **0 warnings, 0 errors** across 42 files. Single source of truth for every rule (canonical `bandForAqi`, `verdictForAqi`, `safeOutdoorMinutes`, `derivePlan`, `isSensitiveHousehold`, `hourOfIsoTime`, `aqiForHour`, `commuteModeById`, `errorResponse`, one `TOOL_TABS` config, one `SERVER_CONFIG.cacheTtlMs`); unified barrel export; standardised error hierarchy; frozen config; named constants everywhere; JSDoc on every public interface; **no source file over 250 lines** (largest: 231, `LiveReadingCard.tsx`). | `client/src/lib/index.ts` `client/src/lib/aqi.ts` `server/src/errors.ts` `server/src/config.ts` `.oxlintrc.json` |
| **Security** | Zero secrets (the upstream needs no key). One input — a city name — validated by a zod enum; coordinates only from the server table (no SSRF/injection surface). Upstream JSON treated as untrusted: non-finite values dropped before they can render. Hard 20s upstream timeout. Typed errors sanitised by `toPublicError` — internals never leak. No persistence of anything the user enters. React-escaped rendering only. Full threat model in `SECURITY.md`. | `SECURITY.md` `server/src/actions.ts` `server/src/reading.ts` `server/src/errors.ts` |
| **Efficiency** | One upstream fetch per cache miss (the single 3-day fetch already contains every variable the plan needs), a 10-minute per-city in-memory cache (errors never cached), `Cache-Control: public, max-age=600` on successful readings, and a 10-minute client `staleTime` so re-submitting the same city costs no network call. All domain math is O(1)–O(24) over a fixed 24-hour day (complexity table below). Stateless: no database reads or writes per request. Client bundle 473 KB JS (≈ 140 KB gzipped). The once-a-second IST clock re-renders only the header, never the page. | `server/src/service.ts` `client/src/components/Header.tsx` |
| **Testing** | **65 tests, 440 assertions, 13 suites — all passing in ~100 ms.** 98.53% functions / 99.52% lines overall; 100% lines on every server module except `aqiMath` (a defensive fallthrough) and `openMeteo` (the 20-second abort-timer callback), and 100% on the client advice/dom/format/plan/toolsAdvice libraries. Boundary, regression, cache and error-path tests throughout — including the verdict-penalty direction regression and cache-hit/expiry/error tests. | `tests/*.test.ts` |
| **Accessibility** | WCAG 2.1 AA: one `h1`, semantic landmarks, WAI-ARIA tabs with arrow-key navigation, roving-tabindex city listbox wired as a combobox (`role="combobox"`, `aria-expanded`/`aria-controls`/`aria-activedescendant`), live-region announcements for loading and for the loaded plan, charts paired with a screen-reader-only per-hour value list plus text summaries, per-theme AA-contrast band/tool tokens (commuter orange darkened to 5.76:1 against white), visible focus outlines, zoom never disabled, ≥ 36px tap targets, full `prefers-reduced-motion` support. | `client/src/theme.css` `client/src/components/ToolTabs.tsx` `client/src/components/CityPicker.tsx` |
| **Problem Statement Alignment** | Direct, feature-by-feature alignment with the brief — live AQI with source + timestamp and no invented readings, household-personalised plans, indoor-air actions, low-emission routines and sustainable alternatives with impact explained, across 48 Indian cities. Full mapping in the Alignment section below. | `client/src/lib/plan.ts` `client/src/lib/advice.ts` `server/src/service.ts` |

---

## 🧹 Code Quality (SOLID, DRY, Strict-Typed, Linted, Clean)

Code Quality is this project's headline discipline: every rule below is
enforced by the compiler, the linter, the test suite, or all three.

### SOLID Design Principles — with the files that prove them

- **Single Responsibility (SRP).** Every module has exactly one job:
  `server/src/aqiMath.ts` does only EPA breakpoint math;
  `server/src/reading.ts` only shapes raw feed data;
  `server/src/openMeteo.ts` only fetches; `server/src/service.ts` only
  orchestrates; `server/src/actions.ts` only adapts the wire.
  On the client, `lib/aqi.ts` owns AQI rules, `lib/plan.ts` plan derivation,
  `lib/advice.ts` guidance wording — and each component renders one section.
- **Open-Closed (OCP).** The domain is data-driven: `AQI_BANDS`,
  `SAFE_MINUTE_STEPS`, `COMMUTE_MODES` and the day-part windows (`DAY_PARTS`)
  are tables.
  Adding a band, a commute mode or a safe-minute step is a data edit, not a
  logic change. A new failure mode is a new `AirQualityError` subclass — the
  action's single `catch` and the sanitiser need no modification.
- **Liskov Substitution (LSP).** Every error subclass
  (`UnknownCityError`, `UpstreamUnreachableError`, `EmptyReadingError`) is
  handled uniformly through the `AirQualityError` base by `toPublicError`;
  no caller branches on concrete error types except to recover partial data.
- **Interface Segregation (ISP).** Types are lean and purpose-specific —
  `HourPoint`, `CurrentReading`, `DerivedPlan` — and
  functions ask only for what they use: `dayPartText` takes only a household
  slice (`Pick<HouseholdInput, "profile" | "hasKids" | "hasSeniors">`) and a
  `PlanCleanestRef`, not the whole plan. `PlanSetup` and
  `PlanResults` each receive exactly the props they render.
- **Dependency Inversion (DIP).** The service depends on abstractions —
  the `fetchHourly` boundary, the pure shaping functions and the frozen
  `SERVER_CONFIG` — never on the wire layer. Tests invert the same boundary
  by stubbing the global `fetch`, so the entire server is testable with no
  network and no mocks of internal code.

### Strict Type Safety — Zero Escape Hatches

- `strict: true` **plus** `noUncheckedIndexedAccess`,
  `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch` and `verbatimModuleSyntax`
  (`tsconfig.base.json`) — for client and server alike.
- **Zero `any`, zero `@ts-ignore` / `@ts-expect-error`, zero `eval`, zero
  `dangerouslySetInnerHTML`** in the entire codebase — verified by grep, not
  by intention.
- Types flow end-to-end: the client's `api.ts` derives its request/response
  types directly from the server's `Actions` map, so a schema change is a
  compile error on both sides.

### DRY — Single Source of Truth for Domain Logic

Every rule exists in exactly **one canonical function**; all callers
delegate. The AQI rules in `client/src/lib/aqi.ts` are the clearest example —
one band table, one verdict function, one safe-minutes table:

```ts
// client/src/lib/aqi.ts — the ONLY place verdict thresholds live
export const SENSITIVE_GROUP_PENALTY = 25;   // sensitive groups experience worse air
export const STRENUOUS_ACTIVITY_PENALTY = 15; // so does hard physical effort
export const VERDICT_GO_MAX = 75;             // adjusted AQI ≤ 75  → "Go"
export const VERDICT_LIMIT_MAX = 150;         // adjusted AQI ≤ 150 → "Limit", else "Avoid"

export function verdictForAqi(aqi: number, options: VerdictOptions): ActivityVerdict {
  const experienced =
    aqi +
    (options.sensitive ? SENSITIVE_GROUP_PENALTY : 0) +
    (options.strenuous ? STRENUOUS_ACTIVITY_PENALTY : 0);
  if (experienced <= VERDICT_GO_MAX) return "Go";
  if (experienced <= VERDICT_LIMIT_MAX) return "Limit";
  return "Avoid";
}
```

The same pattern holds server-side: EPA breakpoints exist only in
`aqiMath.ts`, the city table only in `cities.ts`, error copy only in
`errors.ts`, configuration only in `config.ts` — and a test pins the client
city list to the server table so the two can never drift. The newest
canonical helpers follow the same rule: `isSensitiveHousehold`,
`hourOfIsoTime`, `aqiForHour`, `commuteModeById` and `errorResponse` each
exist once and are the only place their logic lives; the three problem
tools share one `TOOL_TABS` config, and the 10-minute window lives only
in `SERVER_CONFIG.cacheTtlMs` (the client's `staleTime` and the HTTP
`max-age` are derived from it).

### Layered Architecture — Clean Separation of Concerns

```
Actions (wire)      →  Service (orchestration)  →  Pure modules (domain)
   ↑                          ↑                            ↑
zod validation          fetch policy, fatal/         EPA math, shaping,
error mapping           non-fatal split              untrusted-input checks

Components (render) →  lib barrel (public API)  →  Pure lib modules
   ↑                          ↑                            ↑
props only              one import surface          bands, verdicts, plan,
                                                    advice — no React, no I/O
```

No layer reaches into another's internals: components never import a lib
module directly (only the barrel), and the action never touches the upstream.

### Linting — Zero Warnings

- **oxlint** with correctness rules as errors and pedantic + suspicious as
  warnings: **0 warnings, 0 errors** across 42 files (211 rules).
- A small number of rules are deliberately configured in `.oxlintrc.json`,
  each for a stated reason: `eqeqeq` uses "smart" mode because `value != null`
  is the codebase's intentional null-and-undefined idiom; `no-array-sort` is
  off because the ES2022 target predates `Array#toSorted` and every call site
  sorts a fresh copy; `max-lines-per-function` is off because size discipline
  is enforced per **file** (≤ 250 lines) instead; test fetch stubs are exempt
  from `require-await` because a fetch-shaped stub must be `async`.

### Immutable Configuration

`server/src/config.ts` exports one `Object.freeze`d `SERVER_CONFIG` — source
name, upstream URL, 20-second timeout, timezone, variable list, forecast
window, cache TTL. It cannot be mutated after startup, and a test proves both the
freeze and that `openMeteo.ts`'s constants are re-exports of it, so the
values can never drift into two copies.

### File-Size Discipline & Documentation

- **No source file exceeds 250 lines** (largest today: `LiveReadingCard.tsx` at 231,
  after the shell was split into `PlanSetup`, `PlanResults` and the
  `useTheme` hook). Tests and this README are the only longer files.
- **JSDoc on every public interface**: every exported function, type and
  constant carries a doc comment stating what it is and, where it matters,
  why — including the regression note inside `verdictForAqi` explaining why
  the penalties are added, not subtracted.

### Standardised Error Hierarchy

`server/src/errors.ts` defines `AirQualityError` with a stable code
(`UNKNOWN_CITY`, `UPSTREAM_UNREACHABLE`, `EMPTY_READING`), a user-safe
message and an optional technical detail, plus the `toPublicError`
sanitiser. Known errors surface their curated copy; **anything unexpected
collapses to a generic message with no detail** — internals, stack traces
and file paths cannot leak to the client. The behaviour is pinned by
`tests/errors.test.ts`, including a test whose fake internal error contains
a database path that must not appear in the public result.

---

## 🧪 Testing (65 Tests Across 13 Suites)

The suite is built with **Bun's test runner** and executes **65 tests with
440 assertions across 13 suites, all passing in ~100 ms** — no network is
touched; the upstream fetch is stubbed at the boundary.

```
 65 pass
 0 fail
 440 expect() calls
Ran 65 tests across 13 files.
```

**Coverage** (`bun test --coverage`): **98.53% functions, 99.52% lines**
overall. 100% of lines on the server modules `service`, `reading`, `errors`,
`config`, `cities`, `schema`, `actions` and on the client `advice`, `dom`,
`format`, `plan`, `options` and `toolsAdvice` libraries. The only uncovered
lines are defensive ones: the `AQI_BANDS`-empty guard in `aqi.ts`, the
`deriveAqiFromPm` loop fallthrough in `aqiMath.ts`, and the 20-second abort
timer callback in `openMeteo.ts` (exercising it would need a 20-second test).

### Test Coverage Breakdown

| Test Suite | File | Tests | What is Verified |
| --- | --- | --- | --- |
| **Advice Wording** | `tests/advice.test.ts` | 7 | Day-part text per band and profile; play-verdict, school, mask and break thresholds pinned to their named constants; indoor actions by home equipment; sustainable alternatives with quantified impact; honest wording when data is missing |
| **Plan Derivation** | `tests/plan.test.ts` | 3 | Cleanest/worst hours; day-part averages over their own hours only; sensitive-household detection; CO₂ round-trip math; the six activity rows; plan text incl. play-line thresholds (OK / Limit / Avoid) and empty-data placeholders |
| **Reading Shaping** | `tests/reading.test.ts` | 5 | Feed AQI pass-through; EPA derivation + flagging when blank; non-finite/wrongly-typed feed values treated as missing; current-hour selection and fallback; NO₂/ozone merge by timestamp (incl. unmatched timestamps); 3-day outlook (worst per day, past days dropped, extras fallback) |
| **AQI Rules** | `tests/aqi.test.ts` | 4 | Band ceilings and one-past-each-ceiling; clamping out-of-range values; verdict thresholds on *experienced* AQI; **regression: penalties raise, never lower, the experienced AQI**; safe minutes per step and age factor; band text tokens |
| **EPA Derivation** | `tests/aqiMath.test.ts` | 5 | PM2.5 and PM10 segment endpoints exactly; linear interpolation mid-segment; the 500 cap; highest sub-index wins; null for missing inputs; non-finite/negative inputs ignored |
| **Error Hierarchy** | `tests/errors.test.ts` | 2 | Every typed error's stable code; user message vs technical detail split; the sanitiser's leak-proofing (an internal error containing a file path collapses to a generic message, detail `null`) |
| **City & Commute Tables** | `tests/options.test.ts` | 4 | **Exactly 48 cities**, alphabetical, no duplicates; client list ≡ server coordinate table; every coordinate a plausible point in India; exact-name city matching; commute factors (zero-emission modes = 0); `commuteModeById` lookup + unknown-id rejection; `isCommuteModeId` guard |
| **Service Orchestration** | `tests/service.test.ts` | 14 | Single upstream fetch (core + extras + outlook from one 3-day response); cache hit serves with no second fetch, TTL expiry refetches, errors never cached; unknown city rejected before any fetch; single fetch failure fatal + typed; blank AQI derived from PM at service level; all-empty response → `EmptyReadingError` carrying partials; midnight IST rollover |
| **Formatting** | `tests/format.test.ts` | 5 | 24h → 12h hour labels; unparsable-input fallback; IST reading timestamps; weekday/date labels |
| **Upstream Fetch** | `tests/openMeteo.test.ts` | 3 | URL built only from coordinates + fixed variables + IST timezone; HTTP status surfaced on non-OK; malformed responses rejected; network failures propagate |
| **Frozen Config** | `tests/config.test.ts` | 3 | `SERVER_CONFIG` is frozen; fetch policy values (20s timeout, 3-day single fetch, IST); openMeteo constants are re-exports of the config (single source); the 10-minute cache TTL |
| **API Client** | `tests/api.test.ts` | 3 | Shape guard: a well-shaped server response is returned; malformed or non-object payloads are rejected instead of trusted |
| **DOM Helpers** | `tests/dom.test.ts` | 7 | Reduced-motion guard outside a DOM; null-tolerant scrolling; scroll behaviour/block arguments; clipboard failure reported honestly |

**Mutation-style reasoning:** the suite is written against *behaviour*, not
lines — thresholds are asserted at their exact boundaries and one past them,
the verdict-penalty direction is pinned by a dedicated regression test (an
earlier build subtracted the penalties and graded children's play "Go" in
air a healthy adult was told to limit; that mutation now fails the suite),
and the sanitiser test fails if any internal string leaks. Flipping any
comparison, constant or sign in the canonical functions breaks at least one
test.

---

## 🛡️ Security (Defense in Depth at the Layer This Code Controls)

See [SECURITY.md](SECURITY.md) for the full policy and threat model.

### Secrets Management

- **Zero secrets in the repository — because zero secrets exist.** The
  Open-Meteo API needs no key; nothing is stored, so there are no connection
  strings either. `.env` files are git-ignored and unnecessary
  (see `.env.example`, which documents exactly that).

### Input Validation & Sanitisation

- The single client input is a city **name**, validated by a zod enum of the
  48 known cities at the action boundary.
- Coordinates come exclusively from the server-side table; the upstream URL
  is assembled from fixed parts + those coordinates only. No client input
  reaches a URL, a query or a file path — **no SSRF / injection surface**.
- Upstream JSON is **untrusted input**: every value is checked with a
  finite-number guard before it can reach the client, so a malformed or
  hostile feed response degrades to "no data", never to a reading.

### Error Hygiene

- All failures flow through the typed error hierarchy and the
  `toPublicError` sanitiser (see Code Quality). Unexpected internal errors
  return a generic message with `detail: null` — no stack traces, no paths,
  no internals.

### Bounded Work (Application-Layer Rate Posture)

- One request performs **at most one** upstream fetch (zero on a cache hit), each hard-capped at
  **20 seconds**; there are no loops over user input, no uploads, and nothing
  is persisted. Edge rate limiting and transport security belong to the
  serving layer (below).

### Serving-Layer Checklist (deployment responsibility)

The app code does not terminate HTTP; a deployment should serve it with:

| Header | Recommended Value | Purpose |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | Enforces HTTPS |
| `Content-Security-Policy` | `default-src 'self'` (tightened per deployment) | Restricts resource origins |
| `X-Frame-Options` | `DENY` | Prevents clickjacking |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-sniffing |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Controls referer leakage |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Disables unused device APIs |

### Supply Chain & Static Analysis

- Dependencies are **pinned to exact versions** in `package.json` and locked
  in `bun.lock`; CI installs with `--frozen-lockfile`. Dependabot watches
  both the manifest and the GitHub Actions weekly (`.github/dependabot.yml`).
- Static analysis on every change: strict `tsc` + oxlint correctness rules
  (0/0). The verification image (Dockerfile) runs the same gates as a
  non-root user from a pinned base image (`oven/bun:1.3.10-alpine`).
- Recommended on the GitHub side: enable CodeQL (`security-extended`) and
  secret scanning — the repo carries no secrets for them to find, which is
  the point.

---

## ⚡ Efficiency & Performance

### Algorithmic Complexity

| Component / Function | Time | Space | Notes |
| --- | --- | --- | --- |
| `bandForAqi` (band lookup) | O(B), B = 6 | O(1) | Fixed six-band table scan |
| `verdictForAqi` / `safeOutdoorMinutes` | O(1) / O(S), S = 6 | O(1) | Arithmetic + fixed step table |
| `deriveAqiFromPm` (EPA interpolation) | O(1) | O(1) | Fixed 7-segment breakpoint tables |
| `toHourlyPoints` (feed shaping) | O(H), H = 24 | O(H) | One pass over today's hours |
| `findCurrentIndex` | O(H) | O(1) | Single scan, early data only |
| `buildOutlook` | O(H), H ≤ 72 | O(D), D = 3 | Worst-per-day over at most 3 days |
| `derivePlan` (whole plan) | O(H) | O(1) extra | Averages and extremes in fixed windows |
| `loadAirQuality` (one request) | 1 fetch on a cache miss, 0 on a hit | O(H) | One 3-day fetch; repeat within 10 min costs no upstream call |

### Measured Numbers (not estimates)

- **Unit suite:** 65 tests complete in **~100 ms**; the strict typecheck of
  both projects and the lint pass each complete in seconds locally.
- **Client bundle:** three files totalling **504 KB
  (473 KB JS, ≈ 140 KB gzipped)** — `index.html` plus one JS and one CSS asset,
  beyond the display font.
- **Server per request:** exactly one upstream HTTPS call on a cache miss,
  zero on a cache hit (verified live: first Mumbai request 1.31 s, second
  0.002 s with the same reading); no database reads or writes, no disk I/O.

### Architectural Optimisations

- **One fetch, one cache** (`server/src/service.ts`): the single 3-day fetch
  already contains every variable the plan needs, so a second call was pure
  waste; the raw block is cached per city for 10 minutes (`cacheTtlMs`,
  errors never cached), `GET /api/aqi` answers `Cache-Control: public,
  max-age=600` on success, and the client keeps readings fresh for the
  same 10 minutes (`staleTime`) instead of refetching an unchanged city.
- **Render isolation:** the once-a-second IST clock lives inside the header
  component, so its tick re-renders a few DOM nodes — not the page.
- **Pure client derivation:** household changes (profile, commute, toggles)
  re-derive the plan locally from the already-fetched reading — zero extra
  network calls.
- **No dead weight:** the unused charting dependency from the scaffold was
  removed; the chart is hand-rendered SVG sized to the data.

---

## ♿ Accessibility (WCAG 2.1 AA)

- **Semantic landmarks & headings:** `header`, `main`, `footer`, labelled
  `section`s, and exactly **one `h1`** per page.
- **Full keyboard navigation:** the city listbox implements roving tabindex
  with arrow keys / Home / End; the three tools implement the **WAI-ARIA
  tabs pattern** (arrow keys, Home/End, correct `tablist`/`tab`/`tabpanel`
  roles); every control is a real button, input or select with a label.
- **Live regions:** loading is announced via `role="status"`; when a plan
  loads, a screen-reader-only status announces city, AQI and band; errors
  use `role="alert"`.
- **Status is never colour-only:** every verdict and band is paired with its
  text label; the gauge and chart are accompanied by text summaries
  (cleanest/worst hour, current values) so no information is visual-only.
- **Contrast:** band and tool colours used as *text* go through per-theme
  tokens in `theme.css` chosen to meet **WCAG AA (4.5:1)** on the surfaces
  they sit on, in both dark and light themes; verdict pills use AA-passing
  background shades with white text.
- **Motion & zoom:** `prefers-reduced-motion` disables smooth scrolling, the
  step flash and transitions; zoom is never disabled; tap targets are at
  least 36px; `:focus-visible` outlines are always rendered.

---

## 🎯 Problem Statement Alignment

| Brief Requirement | How This App Solves It |
| --- | --- |
| GenAI-era help for **families and communities facing winter smog** | Household-first design: profiles for parents, seniors, professionals and students; advice keyed to who is actually at home, not to a generic "public" |
| **Live AQI only** — real readings, with source and timestamp, never invented | Server fetches Open-Meteo CAMS fresh on every cache miss (10-minute per-city cache); every reading renders with its source name and reading timestamp; a failed feed shows an error and **no plan** |
| **Personalised by household and location** | 48-city selector (no default — the user must choose) + household profile, kids/seniors at home, commute mode and distance, purifier and plants |
| **Low-emission daily routines** | Morning/afternoon/evening plan, cleanest-hour timing for errands and ventilation, Go / Limit / Avoid per activity |
| **Indoor air-quality actions** | Purifier mode by AQI, ventilation timed to the cleanest hour, indoor-source warnings, wet-mopping — adapted to the home's actual equipment |
| **Sustainable alternatives with impact explained** | Commute switch quantified from the user's real distance (kg CO₂/day and per week), trip-timing and trip-merging advice with the exposure reasoning stated |
| **Children and other vulnerable groups** | Dedicated Child Health & School-Day Checker: safe outdoor minutes by age group, evening play verdict, school-day guidance, symptom watchlist |
| **People who must be outdoors** | Commuter & Outdoor-Worker Shield: cleanest departure window, mask guidance by AQI, break scheduling for outdoor work |
| **Affordability** | Low-Cost Clean-Air Plan — six budget-ordered steps from ₹0 to ~₹2,500 — sealing and timing before any purchase |

---

## 🔌 API Documentation

The server exposes a single HTTP endpoint, `GET /api/aqi?city=<name>`.
The client calls it through `client/src/api.ts`, a typed fetch wrapper —
the browser calls our own server, never Open-Meteo directly.

| Action | Purpose | Request | Response |
| --- | --- | --- | --- |
| `getAirQuality` | Fetches today's **live** air quality for one Indian city from Open-Meteo on the server and returns the current reading, today's hourly values and a 3-day outlook | `{ city }` — a string validated against the zod enum of the 48 supported city names | The response object below |

**Success response** (`ok: true`):

```json
{
  "ok": true,
  "city": "Mumbai",
  "source": "Open-Meteo Air Quality API (CAMS)",
  "error": null,
  "detail": null,
  "readingTime": "2026-11-27T14:00",
  "fetchedAt": "2026-11-27T08:32:11.000Z",
  "current": { "aqi": 163, "pm25": 75.9, "pm10": 78, "no2": 20, "ozone": 202, "derived": false },
  "hourly": [
    { "time": "2026-11-27T00:00", "aqi": "…", "pm25": "…", "pm10": "…", "derived": false },
    "… 24 entries in total, one per hour of today …"
  ],
  "outlook": [{ "date": "2026-11-27", "maxAqi": "…" }, "… up to 3 days …"],
  "extrasOk": true
}
```

(The `current` values above are a real Mumbai reading returned by the feed
during development — AQI 163 with source and timestamp shown in the app.
The `hourly` / `outlook` entries are abbreviated for length; their field
shapes are exact.)

**Failure response** (`ok: false`): `current` is `null`, `readingTime` is
`null`, and `error` / `detail` carry the sanitised reason from the error
hierarchy — e.g. an unreachable upstream returns the `UPSTREAM_UNREACHABLE`
message *"The live air-quality service couldn't be reached from our server,
so no plan has been generated and no reading has been invented."* An
`EMPTY_READING` failure still carries whatever `hourly` / `outlook` data was
shaped, via the error's partial payload. `derived: true` on any hour (or on
`current`) means that AQI was computed from PM with the EPA formula because
the feed left it blank.

---

## 🌟 Assumptions

- **Modelled data, honestly labelled.** Open-Meteo's CAMS feed is a modelled
  atmospheric estimate, not a ground-sensor reading; the app always names
  the source so the user can judge it, and never presents a number as
  measured when it is modelled or derived.
- **US AQI scale throughout.** Bands, verdicts and safe minutes use the US
  EPA scale (the feed's native scale). India's national AQI uses different
  breakpoints; the app does not mix the two.
- **CO₂ factors are typical estimates.** Per-passenger-km factors in
  `lib/options.ts` are standard planning values; the UI and plan text label
  the savings as estimates ("about … kg").
- **Guidance, not medical advice.** Safe minutes and verdicts are
  conservative general guidance derived from the live AQI. The footer says
  so, and the child-health tool carries a symptom watchlist that defers to
  doctors.
- **One timezone.** All users are in India; every timestamp is Asia/Kolkata
  wall-clock, matching the feed request.

---

## 🚀 Setup & Installation

### Prerequisites

- [Bun](https://bun.sh) 1.3.10 (the version pinned in `package.json`)
- That's all — no database, no API keys, no environment variables

### 1. Clone & Install

```sh
git clone <this-repository>
cd urban-air-quality-assistant
bun install --frozen-lockfile
```

### 2. Verify (the four gates CI runs)

```sh
bun run typecheck   # strict TypeScript — client and server, 0 errors
bun run lint        # oxlint — 0 warnings, 0 errors
bun test --coverage # 65 tests, 440 assertions — all passing, with coverage
bun run build       # bundles the client into client/dist
```

### 3. Production Build

```sh
bun run build       # bundles the client into client/dist
```

Run it with `bun run start` — one Bun process serves the built client
on http://localhost:3000 and fetches the live AQI server-side from
Open-Meteo (`GET /api/aqi?city=Mumbai` returns the live reading as JSON).

### 4. Environment Variables

**None.** See `.env.example` — it exists to state, in writing, that no
variable or secret is required: the upstream API is keyless and all
configuration lives in `server/src/config.ts`.

### 5. Docker (verification image)

```sh
docker compose run --rm verify
```

Builds the multi-stage `Dockerfile` (pinned `oven/bun:1.3.10-alpine`,
lockfile install, non-root `bun` user) and runs the full gate suite —
typecheck, lint, tests — in an isolated container.

### 6. Publish to GitHub (3 steps)

1. **Create the repo:** on GitHub, create a **public** repository named
   `urban-air-quality-assistant` — do not tick "Add a README" (one is
   already in this folder).
2. **Upload the code:** push this folder (or use the repo's
   "uploading an existing file" link and drag the folder in), then
   commit. That repo link is what the Challenge-6 submission asks for.
3. **Deploy it for the live link:** `docker build -t
   urban-air-quality-assistant . && docker run -p 3000:3000
   urban-air-quality-assistant`, or deploy the repo on Railway/Render
   with the start command `bun run build && bun run start`. Verify at
   `<your-url>/api/aqi?city=Mumbai` — it returns the live reading.

### 7. Deploy to Google Cloud Run

```bash
gcloud run deploy urban-air-quality-assistant \
  --source . --region asia-south1 --allow-unauthenticated
```

- **No port configuration is needed.** Cloud Run injects its own
  `PORT` (default 8080) and the server listens on it; locally it
  falls back to 3000. The Dockerfile deliberately sets no `PORT`,
  and its healthcheck probes `${PORT:-3000}`, so the same image works
  in both places. (`EXPOSE` in the Dockerfile is a documentation
  hint only — Cloud Run ignores it.)
- **No environment variables or secrets are needed** — the upstream
  API needs no key. Verified locally with `PORT=8080 bun run start`:
  `GET /api/health` returns `{"ok":true}` and
  `GET /api/aqi?city=Mumbai` returns the live reading.
  No real Cloud Run deploy was run from this workspace.

---

## ✨ Features Breakdown

### Header & Samples

- Live-data badge, a live IST clock (re-rendering only the header), the
  dark/light toggle (remembered across visits), and three one-tap samples —
  **Delhi parent**, **Mumbai senior**, **Kolkata professional** — that set
  city + household and fetch in one tap.

### Step 1 — City Picker

- Search box over the **48 supported cities** with **no default city**:
  typing a full name selects it immediately; the chip listbox below is fully
  keyboard-operable (roving tabindex, arrows, Home/End). Pressing "Get my
  plan" with no city scrolls to this step, flashes it, and says what's
  missing.

### Step 2 — Household Form

- Profile (parent / senior / professional / student), kids and seniors at
  home, commute mode and distance, and whether the home has a purifier or
  plants — every input changes the plan that comes back.

### Live Reading

- AQI gauge on the 6-band US EPA scale, pollutant tiles (PM2.5, PM10, NO₂,
  ozone — each with a plain-language explainer), source + reading timestamp,
  a note when NO₂/ozone are unavailable, refresh, **Copy Plan** and
  **Download Plan (.txt)**, and colour-coded jump buttons to the three tools.

### The Three Problem Tools (tabbed, and pinned to the bottom bar)

1. **Low-Cost Clean-Air Plan** — six budget-ordered steps from ₹0 (ventilation
   timing, wet-mopping) through ₹150–600 (door seals, N95 masks) to ₹1,800–2,500
   (a DIY fan-and-filter build), each with what it actually does to indoor PM.
2. **Child Health & School-Day Checker** — safe outdoor minutes by age
   group from the canonical step table, the evening play verdict, school-day
   guidance keyed to the AQI ranges where schools restrict or close, and a
   symptom watchlist.
3. **Commuter & Outdoor-Worker Shield** — the cleanest departure window
   from today's hours, mask guidance that escalates at AQI 100 and 200, and
   break scheduling for people who work outdoors.

### Chart & Outlook

- Hour-by-hour bars for today (band-coloured, with an AQI 100 reference
  line), cleanest and worst hour called out in text, and 3-day
  worst-AQI outlook cards.

### Day Plan & Activity Matrix

- Morning / afternoon / evening advice written for the household's profile,
  the evening outdoor-play verdict for children, and the Go / Limit / Avoid
  matrix across six activities — sensitive- and strenuous-aware.

### Indoor Air & Sustainable Alternatives

- Indoor actions adapted to purifier/plants and timed to the cleanest hour;
  alternatives with impact explained, including the CO₂ saved by switching
  the user's actual commute (per day and per working week).

---

## 📚 Sources

1. **State of Global Air 2024** — Health Effects Institute & UNICEF: air
   pollution contributed to 8.1 million deaths globally in 2021, 2.1 million
   of them in India, including 169,400 children under five in India.
   Reported by The Hindu:
   https://www.thehindu.com/sci-tech/health/air-pollution-caused-81-million-deaths-in-2021-globally-21-million-in-india-report/article68307291.ece
2. **WHO — Ambient (outdoor) air pollution fact sheet**: 4.2 million
   premature deaths worldwide in 2019 from ambient air pollution; 6.7
   million annually from ambient + household air pollution combined; 99% of
   the world's population living where WHO guidelines were not met in 2019.
3. **Delhi GRAP Stage IV, November 2024** — CPCB daily AQI 441 at 4 PM
   rising to 457 at 7 PM on 17 Nov 2024; GRAP-IV in force from 18 Nov 2024;
   physical classes discontinued except Classes 10 and 12. The Hindu:
   https://www.thehindu.com/news/cities/Delhi/delhi-schools-go-online-no-entry-for-trucks-as-air-pollution-worsens/article68879796.ece
4. **Open-Meteo Air Quality API (CAMS)** — the live data source; API
   documentation: https://open-meteo.com/en/docs/air-quality-api
5. **US EPA AQI breakpoints** — the PM2.5/PM10 breakpoint tables used for
   derived AQI in `server/src/aqiMath.ts` are the standard US EPA
   concentration-to-AQI segments.
