# Contributing

Thanks for helping improve the Urban Air Quality Assistant. The bar
for this codebase is deliberately high — it is the project's main
quality claim — so please keep every change inside the rules below.

## Getting set up

```sh
bun install
bun run typecheck   # strict TypeScript, client + server
bun run lint        # oxlint — must report 0 warnings, 0 errors
bun test            # the full unit suite
```

All three gates must pass before a change is proposed. CI runs the
same three on every push and pull request.

## Code rules

- **Strict TypeScript, zero escape hatches.** No `any`, no
  `@ts-ignore` / `@ts-expect-error`, no `eval`, no
  `dangerouslySetInnerHTML`. If the compiler pushes back, model the
  data properly instead of silencing it.
- **One canonical home per rule.** AQI bands, verdicts, safe minutes,
  plan derivation, error copy, configuration: each lives in exactly
  one function or module (see the Code Quality section of the
  README). Callers delegate; they never restate a threshold.
- **Named constants, no magic numbers.** Every threshold, limit and
  factor is a named, exported constant with a comment saying what it
  means.
- **Pure logic stays pure.** Domain rules live in `client/src/lib` and
  the pure server modules — no React, no I/O — so they are unit
  tested directly. Components render; the service orchestrates; the
  action validates and adapts.
- **File-size discipline.** No source file over 250 lines. Split by
  responsibility, the way `App.tsx` delegates to `PlanSetup` /
  `PlanResults`.
- **JSDoc on every public interface.** Every exported function, type
  and constant carries a comment that says what it is and, where it
  matters, why.
- **Fail honestly.** Never invent a reading, a number or a fallback
  value. If data is missing, the UI says so — that behaviour is
  tested and must not regress.

## Tests

- New logic ships with tests in `tests/`, named after the module they
  pin (`service.ts` → `service.test.ts`).
- Boundary conditions and error paths are tested, not just the happy
  path. Network access is always stubbed — tests never touch the
  live feed.
- Health-guidance wording (advice thresholds) is pinned exactly;
  changing a threshold means updating its constant, its tests and the
  README together.

## Commits

Write commit messages that say what changed and why, in the present
tense. Keep each commit to one concern.
