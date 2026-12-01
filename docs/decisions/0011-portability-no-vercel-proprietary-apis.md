# 0011 — Portability: no Vercel-proprietary APIs

**Status:** Accepted · 30 Nov 2026

## Context
The tool runs on Vercel now and is expected to move to AWS ECS later. Anything that only works on Vercel would turn that move into a rewrite.

## Decision
The app must run unchanged as a plain Node.js container (`next build` with `output: 'standalone'`, then `node server.js`).

Not allowed:
- `@vercel/*` runtime packages (`@vercel/postgres`, `@vercel/kv`, `@vercel/blob`, `@vercel/edge-config`, `@vercel/og`, `@vercel/analytics`, `@vercel/speed-insights`). Enforced by an ESLint `no-restricted-imports` rule.
- Vercel Cron (`crons` in `vercel.json`). Scheduled work goes behind an authenticated route that any scheduler can call.
- `export const runtime = 'edge'` on routes. Use the Node.js runtime.
- Reading Vercel-only environment variables (`VERCEL_*`) for app logic.

Allowed: `vercel.json` for build settings only; Vercel preview URLs as a workflow convenience.

## Consequences
- Caching must not assume a shared cache across instances (relevant once ECS runs more than one task).
- The `Dockerfile` builds the standalone output, and the CI `container` job builds and starts it on every PR, so portability is tested continuously rather than discovered at migration time.
