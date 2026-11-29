# Threat model (STRIDE)

Assets: training data, accounts, Apple refresh tokens. Entry points: auth, sync, shared plans, admin.

| Threat | Auth | Sync | Shared plans |
|---|---|---|---|
| Spoofing | Apple signature, issuer, audience, expiry; single-use nonce; `sub` of the exchanged code must match | Bearer JWT, device checked in the database | Nothing to spoof: links are public |
| Tampering | Algorithms pinned (RS256 in, HS256 out) | Composite keys `(user_id, id)` and composite foreign keys; strict payload schemas | Snapshot schema is an allow-list |
| Repudiation | Request id in every log line | `server_seq` orders every accepted change | Owner is stored |
| Information disclosure | Tokens stored as hashes, Apple tokens encrypted; no bodies in logs; Sentry scrubbed | Selectors take the user first; an isolation test for every route | 128-bit token, no history, no owner in the response |
| Denial of service | Throttling, body size limit | 200 changes per push, bounded pages and JSON | Throttling, expiry, body size limit |
| Elevation of privilege | Refresh reuse revokes the device | No cross-user parent can be referenced | Only the owner can revoke |

Accepted risks:

- Application throttling is approximate (non-atomic counters). Volumetric attacks are the host's job.
- Last write wins can lose the older of two simultaneous edits ([ADR 0002](../adr/0002-offline-first-with-outbox.md)).
- Anyone with a share link can read the plan until it expires or is revoked. That is the feature.
- The server can read training data: no end-to-end encryption, because the web panel needs the data.
