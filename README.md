# Workshop Tracker (Virtual Labs, IIIT Hyderabad)

Rebuild of the Virtual Labs Outreach / Workshop Tracker. The previous tool is kept as reference only.

**Stack:** Next.js 16 · TypeScript · Tailwind v4 · Supabase (PostgreSQL) · NextAuth.js (Google) · Resend. Previews and staging on Vercel; production on AWS ECS. Reasons for each choice are in [`docs/decisions/`](docs/decisions/README.md).

## Run it locally

Needs Node.js 22 (`nvm use` reads `.nvmrc`).

```bash
npm ci
cp .env.example .env.local   # fill in values; see docs/environment.md
npm run db:migrate           # creates/updates tables in the database in .env.local
npm run dev                  # http://localhost:3000
```

Before pushing, the same checks CI runs:

```bash
npm run lint && npm run typecheck && npm run build
```

Container build, as it will run on AWS ECS:

```bash
docker build -t workshop-tracker .
docker run -p 3000:3000 workshop-tracker
```

## Working on a feature

1. Pick an issue from **Backlog** on the project board, assign yourself, move it to **In Progress**.
2. Branch from `main`: `feature/workshop-list`, `fix/login-redirect`, `chore/ci-cache`.
3. Open a **draft PR** early and write `Closes #N` in the description.
4. Mark it ready for review when done. It merges after one approval and a green `verify` check.

## Database changes

Add a new numbered file in `db/migrations/` (e.g. `0002_workshops.sql`), never edit one that has already been applied. Run `npm run db:migrate`. See ADR 0003.

## Sample data (staging only)

To try the tracker with realistic data, run `db/samples/add-sample-data.sql` in the Supabase SQL Editor of the **staging** project. It adds 24 nodal centres named "Sample …" (NCIDs 90001–90024), six coordinators (`coordinator01`–`06@sample.vlabs.invalid`, usable on preview links with the team passcode), templates, and about 180 workshops: completed, results due, scheduled and archived. Remove it all with `db/samples/remove-sample-data.sql`. **Never run these on production.**

## Backups

Nightly, encrypted, kept 30 days. How to check them and how to restore: [docs/runbooks/backup-and-restore.md](docs/runbooks/backup-and-restore.md).

## Styling

The shared VLabs theme (`src/styles/vlabs-theme.css`) is loaded by `src/app/globals.css`. Don't edit the theme file; put overrides in `globals.css`. Use `vl-*` Tailwind colours (`bg-vl-navy`, `text-vl-muted`) instead of hex values. Rules: [ADR 0012](docs/decisions/0012-shared-vlabs-theme.md).
