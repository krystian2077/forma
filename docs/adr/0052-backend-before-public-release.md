# 0052. The server before a public release: a row quota, a hidden admin, no public docs, restores that forget

- Status: accepted
- Date: 2026-12-08

## Context
The full audit (docs/23 §8, §4) left five things to close before strangers can sign in:
one account could fill the disk, the admin and the API documentation were public, a restored backup
would bring back accounts deleted after it was made (GDPR), and a refresh token stayed usable until its
successor was used, with signing in and refreshing sharing one rate limit.

## Decision
1. **Row quota per account and table** (`SYNC_ROW_LIMITS`, default `SYNC_ROW_LIMIT = 20 000`; sets
   300 000). A push may still change existing rows of a full table; a new row gets the rejection `quota`.
   Deleted rows count until they are purged. The phone parks the change like any other refusal, so it
   shows in Account → copy on the account as stuck, without an alert.
2. **The admin lives under `ADMIN_PATH`** (production refuses to start without a path of 16+ characters),
   and Caddy answers 404 to it unless the address is in `ADMIN_IPS`.
3. **No docs and no schema on production** (`API_DOCS = False`). The client is generated from the
   committed `packages/api/openapi.json`, so nothing needs them there. The `/api/docs` redirect is gone.
4. **`DeletedAccount`** keeps a SHA-256 of Apple's identifier and the date for 35 days (backups live 30).
   `restore.sh` writes the live list to a file before restoring, and `forget_deleted_accounts` reads it
   after the switch and deletes again every restored account created before its deletion. Apple is
   asked to revoke again by the nightly retry.
5. **A 30-second grace for refresh tokens.** An old token works again only while its successor is unused
   and younger than 30 s (a lost response); after that its use is treated as theft and the device is
   revoked. `/auth/apple` (30/min per address) and `/auth/refresh` (60/min) have separate limits; many people
   share one address (gym wifi, carrier NAT).

## Considered
- **A byte quota:** closer to the real cost, but it needs the size of every row; rows are small and
  similar, so a count is enough and costs one indexed `COUNT` per table in a push.
- **Deleting restored accounts by hand (old runbook):** the list of who to delete was nowhere after a
  restore.
- **Keeping the list of deletions outside the database:** one more place to back up and protect.
- **An unlimited grace while the successor is unused (before):** a token stolen from a backup of the
  phone stays usable for as long as the phone does not refresh.

## Consequences
- An account deleted in the hours before a failure, when the live database cannot be read, is missing
  from the list (the newest backup does not know it); the runbook says to delete it by hand.
- A phone that loses a refresh response and stays offline for more than 30 s has to sign in again.
- Raising a limit is a settings change and a deployment; the phone sends a parked change again only
  after the next edit of that record or a server restore (`requeueEverything`). No real account is near
  a limit, so an automatic retry waits until one is (docs/16, known problems).
