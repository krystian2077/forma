#!/usr/bin/env bash
# restore.sh <file.dump.age> <age-identity-file> <database>
# Restores into a new, empty database; it never overwrites one.
set -euo pipefail
file=$(realpath "$1") identity=$(realpath "$2") database=$3
cd "$(dirname "$0")"

docker compose exec -T db createdb -U forma "$database"
age -d -i "$identity" "$file" |
  docker compose exec -T db pg_restore -U forma -d "$database" --no-owner --exit-on-error --single-transaction
echo "restored into $database; see docs/runbooks/database-unavailable.md for switching over"
