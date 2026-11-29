# 0031. Encrypt Apple refresh tokens

- Status: accepted
- Date: 2026-11-29

## Context and problem

Deleting an account must revoke access at Apple, which needs the refresh token obtained at sign-in.

## Considered options

1. Plain text
2. Encrypted with a key outside the database
3. Not stored

## Decision

Option 2: Fernet with key rotation. Account deletion never waits for Apple; a failed revocation is queued.

## Consequences

- Good: A leaked database dump does not leak Apple tokens.
- Bad: One more secret to keep; losing it means old tokens cannot be revoked.
