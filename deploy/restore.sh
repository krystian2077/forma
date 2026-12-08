#!/usr/bin/env bash
# restore.sh <file.dump.age> <age-identity-file> <database>
# Restores into a new, empty database; it never overwrites one.
set -euo pipefail
file=$(realpath "$1") identity=$(realpath "$2") database=$3
cd "$(dirname "$0")"
umask 077

# Accounts deleted after the backup was made would come back with it (GDPR). The live database
# remembers them, so their list is kept before anything else happens.
deleted=deleted-accounts.csv
query="\copy (SELECT apple_sub_hash, extract(epoch FROM deleted_at) FROM accounts_deletedaccount) TO STDOUT WITH CSV"
if docker compose exec -T db psql -U forma -d forma -Atc "$query" > "$deleted"; then
  echo "kept $(wc -l < "$deleted") deleted account(s) in $deleted"
else
  echo "the live database cannot be read; get the list from the newest backup (runbook)" >&2
  : > "$deleted"
fi

docker compose exec -T db createdb -U forma "$database"
age -d -i "$identity" "$file" |
  docker compose exec -T db pg_restore -U forma -d "$database" --no-owner --exit-on-error --single-transaction
echo "restored into $database; next: docs/runbooks/database-unavailable.md (forget_deleted_accounts < $deleted)"
