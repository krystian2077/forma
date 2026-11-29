#!/usr/bin/env bash
# Encrypted dump to another machine. Cron, daily. Needs age and rclone.
set -euo pipefail
cd "$(dirname "$0")"
setting() { sed -n "s/^$1=//p" .env; }

recipient=$(setting BACKUP_AGE_RECIPIENT)
remote=$(setting BACKUP_REMOTE)
: "${recipient:?BACKUP_AGE_RECIPIENT is empty}" "${remote:?BACKUP_REMOTE is empty}"

umask 077
folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT
file="$folder/forma-$(date -u +%Y%m%dT%H%M%SZ).dump.age"

docker compose exec -T db pg_dump -U forma -Fc --exclude-table-data=cache forma | age -r "$recipient" > "$file"
test -s "$file"
rclone copy "$file" "$remote"
# Deleted accounts disappear from backups after 30 days (docs/12).
rclone delete --min-age 30d "$remote"
echo "saved $(basename "$file")"
