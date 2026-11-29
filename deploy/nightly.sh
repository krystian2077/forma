#!/usr/bin/env bash
# Cron, daily, after the backup.
set -euo pipefail
cd "$(dirname "$0")"
failed=0
for command in purge_deleted forget_expired forget_shared_plans retry_apple_revocations; do
  docker compose exec -T api python manage.py "$command" || failed=1
done
exit "$failed"
