# 0003 — Database: Supabase (PostgreSQL)

**Status:** Accepted · 2 Nov 2026 (audit D1)

## Context
Google Sheets has no transactions, referential integrity or safe concurrent writes, and each call costs 200–800 ms plus quota.

## Decision
PostgreSQL hosted on Supabase (free tier). Supabase is used as a **database only**: authentication stays with NextAuth (ADR 0007) and the app does not depend on Supabase Auth, Storage or Edge Functions.

## Consequences
- Schema changes are SQL migrations committed to the repo, not edits in the Supabase table editor. The table editor is for inspecting and correcting data.
- Serverless functions connect through Supabase's connection pooler to avoid exhausting connections.
- Because only standard Postgres is used, moving to Cloud SQL or RDS later (e.g. alongside ECS) is a connection-string change plus a data copy.
- Row Level Security is not the authorisation layer, since queries run server-side with a service credential; RBAC is enforced in route handlers. Revisit if any client-side Supabase access is ever added.
