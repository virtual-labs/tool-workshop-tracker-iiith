#!/usr/bin/env bash
# Restores a backup made by db-backup.sh into a NEW, EMPTY database. If the
# database has no tables yet, it first creates them from exactly the migrations
# the backup was taken with. See docs/runbooks/backup-and-restore.md.
#
#   RESTORE_DATABASE_URL=...  (the NEW database; Session pooler string, port 5432)
#   BACKUP_PASSPHRASE=...
#   ./scripts/db-restore.sh path/to/workshop-tracker-backup_….tar.gz.gpg
set -euo pipefail

: "${RESTORE_DATABASE_URL:?Set RESTORE_DATABASE_URL}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
FILE="${1:?Give the backup file to restore}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "→ decrypting"
gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 --decrypt "$FILE" 3<<<"$BACKUP_PASSPHRASE" \
  | tar -C "$WORK" -xzf -

echo "→ checking the target database"
want="$(cat "$WORK/migrations.txt")"
have="$(psql "$RESTORE_DATABASE_URL" -tAc "select string_agg(version, E'\n' order by version) from schema_migrations" 2>/dev/null || true)"

# A brand-new database: create exactly the tables the backup was taken with.
if [ -z "$have" ] && ! psql "$RESTORE_DATABASE_URL" -tAc "select 1 from information_schema.tables where table_name = 'schema_migrations'" | grep -q 1; then
  echo "→ new database: creating tables from the backup's migrations"
  while read -r version; do
    [ -z "$version" ] && continue
    file="db/migrations/$version.sql"
    [ -f "$file" ] || { echo "✗ $file is missing from this copy of the repo"; exit 1; }
    psql "$RESTORE_DATABASE_URL" --quiet --set ON_ERROR_STOP=1 --file="$file" >/dev/null 2>&1 \
      || { echo "✗ couldn't apply $file"; exit 1; }
    echo "  applied $version"
  done <<<"$want"
  have="$(psql "$RESTORE_DATABASE_URL" -tAc "select string_agg(version, E'\n' order by version) from schema_migrations")"
fi
if [ "$have" != "$want" ]; then
  echo "✗ The target database's migrations don't match the backup."
  echo "  Backup was taken with:"; sed 's/^/    /' <<<"$want"
  echo "  Target database has:";   sed 's/^/    /' <<<"${have:-    (none: run the migrations first)}"
  echo "  Restore into a brand-new database instead; the tables are then created automatically."
  exit 1
fi
rows="$(psql "$RESTORE_DATABASE_URL" -tAc "select (select count(*) from users)+(select count(*) from institutes)+(select count(*) from workshops)+(select count(*) from templates)")"
if [ "$rows" != "0" ]; then
  echo "✗ The target database already has data ($rows rows). Restore only into a new, empty database."
  exit 1
fi

echo "→ loading data"
psql "$RESTORE_DATABASE_URL" --quiet --set ON_ERROR_STOP=1 --single-transaction --file="$WORK/data.sql" >/dev/null

after="$(psql "$RESTORE_DATABASE_URL" -tAc "
  select 'users=' || (select count(*) from users)
      || ' institutes=' || (select count(*) from institutes)
      || ' workshops=' || (select count(*) from workshops)
      || ' templates=' || (select count(*) from templates)")"
echo "  backup had:   $(cat "$WORK/counts.txt")"
echo "  restored now: $after"
[ "$after" = "$(cat "$WORK/counts.txt")" ] && echo "✓ restore complete, all counts match" || { echo "✗ counts differ"; exit 1; }
