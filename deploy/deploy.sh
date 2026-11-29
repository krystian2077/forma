#!/usr/bin/env bash
# Migrates with the new image first. "compose up" alone would remove the running API before it
# knows whether the migration succeeded.
set -euo pipefail
cd "$(dirname "$0")"
RELEASE=$(git rev-parse --short HEAD 2>/dev/null || echo unknown)
export RELEASE
docker compose build
docker compose run --rm migrate
docker compose up -d --wait
