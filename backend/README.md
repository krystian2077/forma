# Backend

Django 5.2 and Django Ninja on PostgreSQL 16. Stores and synchronizes; product logic lives on the phone ([ADR 0003](../docs/adr/0003-django-ninja-thin-backend.md)).

| Application | What                                                                                   |
| ----------- | -------------------------------------------------------------------------------------- |
| `accounts`  | Sign in with Apple, tokens, deleting an account ([design](../docs/design/002-auth.md)) |
| `training`  | The 19 synchronized tables and what a device may send for each                         |
| `sync`      | Push and pull ([design](../docs/design/001-sync.md))                                   |
| `content`   | Exercises and programs published from `content/`                                       |
| `sharing`   | Plans behind a public link                                                             |
| `common`    | Errors, logging, throttling, field types                                               |

Inside: `api` (thin) → `services` (writes, transactions) and `selectors` (reads) → `models`. import-linter enforces it, and `tests/test_architecture.py` breaks every rule on purpose. Every private route needs an isolation test: `tests/test_routes.py` fails without one.

## Development

Needs Docker and [uv](https://docs.astral.sh/uv/) 0.13.

```bash
pnpm dev:api        # PostgreSQL on port 5434, migrations, Django on 0.0.0.0:8000
pnpm check:api      # ruff, mypy, import-linter, pytest, end-to-end
pnpm api:generate   # after changing the API: OpenAPI and the TypeScript client
```

In `backend/`:

```bash
uv run pytest apps/sync                                  # part of the tests
uv run python scripts/e2e.py                             # live server with a fake Apple
uv run python manage.py createsuperuser                  # for /admin
uv run python manage.py import_exercises ../content/exercises
uv run python manage.py load_programs ../content/programs
```

Documentation of the API: http://localhost:8000/api/v1/docs. Errors always look like `{"error": {"code": "...", "message": "..."}}`; the app reacts to the code.

Development settings accept Sign in with Apple from Expo Go (audience `host.exp.Exponent`). Production settings cannot.

## Deployment: Hetzner

Nothing has been deployed yet. The steps below were checked locally with a production image and a local certificate, not on Hetzner.

1. **Server.** Germany or Finland, Debian 13, at least 2 GB of memory, SSH key only. Cloud firewall: inbound 22 (your address), 80, 443 (TCP and UDP). Turn on unattended upgrades.
2. **DNS.** An A (and AAAA) record of the API domain. HSTS is sent with `includeSubDomains; preload`, so every subdomain of it has to use HTTPS.
3. **Programs.** Docker Engine with Compose, `age`, `rclone`, `git`.
4. **Code and secrets.**

   ```bash
   git clone <repository> /opt/forma && cd /opt/forma/deploy
   cp .env.example .env && chmod 600 .env   # fill it in; every comment says how
   ./deploy.sh
   curl https://<domain>/api/v1/health
   ```

5. **Backups.** On your computer: `age-keygen -o forma-backup.key`. The public key goes to `BACKUP_AGE_RECIPIENT`; the private one never touches the server. `BACKUP_REMOTE` is an rclone remote outside this server in the EU (Storage Box or Object Storage). Without the private key backups cannot be read, so keep two copies of it.
6. **Cron** (root):

   ```
   15 2 * * * /opt/forma/deploy/backup.sh  >> /var/log/forma.log 2>&1
   45 2 * * * /opt/forma/deploy/nightly.sh >> /var/log/forma.log 2>&1
   ```

   Monitor that the backup of today exists; a silent cron is not a backup. Test a restore every month ([runbook](../docs/runbooks/database-unavailable.md)).

7. **Content:** `docker compose cp ../content api:/tmp/content`, then `docker compose exec api python manage.py import_exercises /tmp/content/exercises`.

**New version:** `git pull && ./deploy.sh`. It migrates first; if that fails, the old version keeps running. Plain `docker compose up --build` would remove the running API before the migration ends. Migrations have to work with the previous version (expand, migrate, contract).

**Rate limits.** Django counts requests in the database, approximately. Against a flood use the Hetzner firewall; plain Caddy has no rate limiting.

## Deployment: Railway (alternative)

Region EU West (Amsterdam). A service from `backend/Dockerfile`, a PostgreSQL service, the variables from `deploy/.env.example` plus `DATABASE_URL`; pre-deploy command `python manage.py migrate --noinput && python manage.py createcachetable`; gunicorn on port 8000. Its backups stay inside Railway and are described as still under development, so `pg_dump` to another place is needed there too. Not tried.

## Environment

| Variable                                                                       | Required | Notes                                  |
| ------------------------------------------------------------------------------ | -------- | -------------------------------------- |
| `DATABASE_URL`, `SECRET_KEY`, `JWT_SIGNING_KEY`, `ALLOWED_HOSTS`               | yes      | keys of at least 50 characters         |
| `APPLE_BUNDLE_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY_BASE64` | yes      | from Apple Developer                   |
| `APPLE_TOKEN_ENCRYPTION_KEYS`                                                  | yes      | first one encrypts, all decrypt        |
| `SENTRY_DSN`, `RELEASE`                                                        | no       | errors only, scrubbed by an allow-list |
