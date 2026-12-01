# 0005 — Backend: Next.js route handlers

**Status:** Accepted · 2 Nov 2026 (audit D3)

## Context
The existing Express backend is thin: CRUD over Sheets plus email.

## Decision
Backend logic lives in App Router route handlers (`app/api/**/route.ts`) and server actions, running on the Node.js runtime. Data access and RBAC checks live in `src/server/` so they can be unit-tested without HTTP.

## Consequences
One deployable unit. Every handler checks the session and role before touching data; nothing relies on the UI hiding a button. Inputs are validated with a schema library at the boundary.
