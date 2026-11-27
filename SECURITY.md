# Security Policy

## Reporting a vulnerability

If you find a security issue, please report it privately to the
maintainer (Gulfam Siddique) instead of opening a public issue.
Include what you found, how to reproduce it, and the impact you
believe it has. You can expect an acknowledgement within 72 hours.

## Supported versions

Only the latest state of the `main` branch is supported. There are no
backported fixes for older snapshots.

## Threat model & controls

This app handles no accounts, no payments, no user-generated content
and no secrets. Its attack surface is deliberately tiny, and the
controls below are the ones this code itself implements (see the
Security section of the README for the full discussion):

- **No secrets exist.** The upstream (Open-Meteo Air Quality API)
  needs no API key, and none is stored anywhere. `.env` files are
  git-ignored and unnecessary — see `.env.example`.
- **One input, strictly validated.** The only client input is a city
  *name*, validated by a zod enum of the 48 known cities. Coordinates
  come exclusively from the server-side table (`server/src/cities.ts`),
  so no part of the upstream URL can be influenced by the client —
  there is no SSRF or injection surface.
- **Upstream data is untrusted.** Every value in the feed response is
  checked to be a finite number before it can reach the client
  (`server/src/reading.ts`); a malformed or hostile response degrades
  to "no data", never to a fabricated reading.
- **Bounded upstream work.** Each request performs at most two
  upstream fetches, each with a hard 20-second timeout
  (`server/src/config.ts`), so a hung or hostile feed cannot hang the
  server.
- **Error hygiene.** Failures are mapped through a typed error
  hierarchy (`server/src/errors.ts`); unexpected internal errors
  collapse to a generic message with no detail — stack traces, file
  paths and internals never reach the client.
- **No persistence.** Nothing the user enters is stored. Readings are
  fetched fresh per request and discarded; the only client-side
  persistence is the theme preference in `localStorage`.
- **Safe rendering.** The UI renders only React-escaped text: no
  `dangerouslySetInnerHTML`, no `eval`, no dynamic code execution.
  Downloads are generated from an in-memory Blob.

## Out of scope

HTTP transport concerns (TLS, security headers, CORS policy, rate
limiting at the edge) belong to the serving layer that hosts the app,
not to this codebase; the README's Security section lists the headers
a deployment should serve.
