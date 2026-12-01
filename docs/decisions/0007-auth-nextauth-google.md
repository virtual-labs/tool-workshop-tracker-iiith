# 0007 — Authentication: NextAuth.js with Google

**Status:** Accepted · 2 Nov 2026 (audit §3)

## Decision
NextAuth.js (Auth.js) with the Google provider. Sessions in httpOnly cookies. A user may sign in only if their email exists in the `users` table; their role comes from that row, not from Google.

## Consequences
- Staging and production use separate Google OAuth client IDs.
- The audit flags NextAuth as medium maintenance risk because of breaking changes between majors. Pin to the current major, keep it patched, and keep auth calls behind `src/server/auth.ts` so an upgrade touches one module.
