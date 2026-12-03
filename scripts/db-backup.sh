#!/usr/bin/env bash
# Exports the app's data and encrypts it. Used by .github/workflows/backup.yml
# every night, and can be run by hand.
#
#   BACKUP_DATABASE_URL=...  (Supabase "Session pooler" string, port 5432)
#   BACKUP_PASSPHRASE=...    (kept in the team's password manager)
#   ./scripts/db-backup.sh [output-folder]
#
# What's saved: every row of every table in the public schema (users, nodal
# centres, workshops, templates), plus the list of migrations the database
# had at the time. Not saved: the table definitions themselves, which live in
# db/migrations and are recreated from there on restore (see the runbook).
set -euo pipefail

: "${BACKUP_DATABASE_URL:?Set BACKUP_DATABASE_URL}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
OUT="${1:-.}"
STAMP="$(TZ=Asia/Kolkata date +%Y-%m-%d_%H%M)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "→ exporting data"
pg_dump "$BACKUP_DATABASE_URL" \
  --data-only --schema=public \
  --exclude-table-data=public.schema_migrations \
  --no-owner --no-privileges \
  --file="$WORK/data.sql"

psql "$BACKUP_DATABASE_URL" -tAc \
  "select string_agg(version, E'\n' order by version) from schema_migrations" > "$WORK/migrations.txt"
psql "$BACKUP_DATABASE_URL" -tAc "
  select 'users=' || (select count(*) from users)
      || ' institutes=' || (select count(*) from institutes)
      || ' workshops=' || (select count(*) from workshops)
      || ' templates=' || (select count(*) from templates)" > "$WORK/counts.txt"

# Refuse to produce a backup that is obviously broken.
grep -q 'COPY public.workshops' "$WORK/data.sql" || { echo "✗ export has no workshops table"; exit 1; }
[ -s "$WORK/migrations.txt" ] || { echo "✗ couldn't read the migration list"; exit 1; }

mkdir -p "$OUT"
FILE="$OUT/workshop-tracker-backup_$STAMP.tar.gz.gpg"
tar -C "$WORK" -czf - data.sql migrations.txt counts.txt \
  | gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 \
        --symmetric --cipher-algo AES256 --output "$FILE" 3<<<"$BACKUP_PASSPHRASE"

echo "✓ $FILE ($(du -h "$FILE" | cut -f1)) — $(cat "$WORK/counts.txt")"
