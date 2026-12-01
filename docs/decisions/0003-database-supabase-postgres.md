# 0003 — Database: Supabase (PostgreSQL)

**Status:** Accepted · 2 Nov 2026 (audit D1)

## Context
Google Sheets has no transactions, referential integrity or safe concurrent writes, and each call costs 200–800 ms plus quota.

## Decision
PostgreSQL hosted on Supabase (free tier). Supabase is used as a **database only**: authentication stays with NextAuth (ADR 0007) and the app does not depend on Supabase Auth, Storage or Edge Functions.

## How the app connects (decided 30 Nov 2026)
- Project `workshop-tracker-staging`, region **ap-south-1 (Mumbai)**, so data stays in India and sits next to the Vercel functions (region bom1). Owned by `workshop-tracker@vlabs.ac.in`.
- **Data API off.** The browser never talks to the database. The server connects with a plain Postgres client (`postgres` package) through Supabase's transaction pooler, using `DATABASE_URL`. No `@supabase/supabase-js`.
- **RLS on, with no policies**, as a safety net in case the Data API is ever enabled.
- Migrations are SQL files in `db/migrations/`, applied with `npm run db:migrate` (or pasted into the SQL editor; each file records itself, so both routes agree). The Supabase GitHub integration is not used.

## Consequences
- Schema changes are SQL migrations committed to the repo, not edits in the Supabase table editor. The table editor is for inspecting and correcting data.
- Serverless functions connect through Supabase's connection pooler to avoid exhausting connections.
- Because only standard Postgres is used, moving to Cloud SQL or RDS later (e.g. alongside ECS) is a connection-string change plus a data copy.
- Row Level Security is not the authorisation layer, since queries run server-side with a service credential; RBAC is enforced in route handlers. Revisit if any client-side Supabase access is ever added.
