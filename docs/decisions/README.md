# Architecture Decision Records

Each file records one decision: the context, what was decided, and what follows from it. Format follows Michael Nygard's ADR template. Numbers are never reused; a reversed decision gets a new ADR that supersedes the old one.

| ADR | Decision | Status | Audit ref |
| --- | --- | --- | --- |
| [0001](0001-record-architecture-decisions.md) | Record decisions as ADRs | Accepted | Phase 0 |
| [0002](0002-frontend-nextjs-typescript-tailwind.md) | Next.js 16 + TypeScript + Tailwind v4 | Accepted | §3 |
| [0003](0003-database-supabase-postgres.md) | Supabase (PostgreSQL) | Accepted | D1 |
| [0004](0004-hosting-vercel.md) | Vercel for previews/staging, AWS for production | Accepted | D2 |
| [0005](0005-backend-nextjs-route-handlers.md) | Next.js route handlers as the backend | Accepted | D3 |
| [0006](0006-email-resend.md) | Resend for transactional email | Accepted | D4 |
| [0007](0007-auth-nextauth-google.md) | NextAuth.js with Google provider | Accepted | §3 |
| [0008](0008-fixed-schema.md) | Fixed schema instead of dynamic columns | Accepted | D7 |
| [0009](0009-staging-access.md) | Staging protected by in-app Google sign-in | Accepted | D8 |
| [0010](0010-data-migration-deferred.md) | Sheets data migration deferred | Deferred | D6 |
| [0011](0011-portability-no-vercel-proprietary-apis.md) | No Vercel-proprietary APIs (ECS later) | Accepted | new |
| [0012](0012-shared-vlabs-theme.md) | Shared VLabs theme, Palette A | Accepted | U1 |
| [0013](0013-backups.md) | Nightly encrypted backups via GitHub Actions | Accepted | Phase 3 |
| [0014](0014-data-access-for-the-team.md) | How the team views and analyses data | Accepted | new |
