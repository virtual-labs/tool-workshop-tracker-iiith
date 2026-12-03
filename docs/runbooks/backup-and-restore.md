# Backups and restoring

## How backups work

- Every night at 02:00 IST, the **Database backup** GitHub Action exports all data (users, nodal centres, workshops, templates) and the list of migrations, encrypts it with a passphrase, and stores the file with that run for **30 days**.
- The file is encrypted because the repo is public: anyone with a GitHub account can download Action files.
- Table definitions aren't in the backup; they're recreated from `db/migrations` during a restore.

Secrets used (repo **Settings → Secrets and variables → Actions**):

| Secret | What it is |
| --- | --- |
| `BACKUP_DATABASE_URL` | Supabase **Session pooler** connection string (port **5432**) for the database to back up |
| `BACKUP_PASSPHRASE` | The encryption passphrase. **Also stored in the team password manager. Without it, every backup is useless.** |
| `RESTORE_DATABASE_URL` | Only when restoring: Session pooler string of the **new, empty** database |

## Checking backups are running

Repo → **Actions** → **Database backup**. Each night should show a green tick. Open a run to see the summary line, e.g. `users=5 institutes=62 workshops=210 templates=6`.

GitHub emails a failed scheduled run to whoever last edited `backup.yml`.

**GitHub pauses scheduled Actions in public repos after 60 days with no commits.** If the repo goes quiet, check the Actions tab and re-enable the workflow if a banner says it was disabled.

## Restoring (about 15 minutes)

Restores always go into a **new, empty** database, never over the top of an existing one. The script refuses if the target has data.

1. **Create a new Supabase project:** Mumbai region, Data API off, RLS on (see ADR 0003). Copy its **Session pooler** string (Connect → Direct → Session pooler → URI) with the password filled in.
2. **Add it as a secret:** in GitHub, add or update `RESTORE_DATABASE_URL` with that string.
3. **Find the backup to restore:** Actions → **Database backup**. Open the run you want, usually the latest green one. Its web address ends in `/actions/runs/1234567890`; that number is the **run ID**.
4. **Run the restore:** Actions → **Restore database backup** → **Run workflow**. Enter the run ID and type `RESTORE` in the confirm box, then start it.
5. **Check the result:** the run's last lines should read `✓ restore complete, all counts match`.
6. **Point the app at the new database:** update `DATABASE_URL` in Vercel (Production and Preview) with the new project's **Transaction pooler** string (port 6543), then redeploy. Also update `BACKUP_DATABASE_URL` so nightly backups follow the new database.
7. **Tidy up:** delete the `RESTORE_DATABASE_URL` secret.

## Practise once

Do a practice restore into a throwaway Supabase project before real data goes in, and again every few months. A backup you have never restored is a hope, not a backup.

## Running by hand (Linux or macOS, with PostgreSQL client tools)

```bash
BACKUP_DATABASE_URL=... BACKUP_PASSPHRASE=... ./scripts/db-backup.sh ./backups
RESTORE_DATABASE_URL=... BACKUP_PASSPHRASE=... ./scripts/db-restore.sh ./backups/workshop-tracker-backup_….tar.gz.gpg
```
