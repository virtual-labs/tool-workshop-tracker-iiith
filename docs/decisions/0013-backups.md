# 0013 — Nightly encrypted backups via GitHub Actions

**Status:** Accepted · 2 Dec 2026

## Context
Supabase's free plan keeps no backups. On 2 Dec 2026 the staging database was deleted by mistake and had to be rebuilt from the migrations; no real data was lost only because none had been entered yet.

## Decision
- A scheduled GitHub Action exports the data nightly with `pg_dump` (data only; table definitions come from `db/migrations`), encrypts it with AES-256 using a team passphrase, and keeps each file for 30 days as a workflow artifact.
- Restores go only into a new, empty database, through a manual "Restore database backup" Action that requires typing `RESTORE`. The restore script recreates the tables from exactly the migrations the backup was taken with, loads the data in a single transaction, and checks the row counts.
- Both scripts were tested end to end: back up, restore into an empty database, compare every row.

## Consequences
- Free, and independent of Supabase, so it also covers the move to AWS (point `BACKUP_DATABASE_URL` at the new database).
- Up to a day of changes can be lost. Acceptable for this tool's volume; revisit if usage grows.
- The passphrase must be kept safe in the team password manager; losing it makes every backup unreadable.
- GitHub pauses scheduled workflows after 60 days without commits in a public repo; the runbook says how to check.
- Once production runs on AWS, consider RDS automated snapshots (point-in-time restore) in addition.
