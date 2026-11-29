# 0027. Refresh rotation that survives lost responses

- Status: accepted
- Date: 2026-11-29

## Context and problem

Rotation normally treats any reuse as theft, but a phone that lost the response in a basement also reuses its token.

## Considered options

1. Strict single use
2. A time window
3. The old token works until its successor is used

## Decision

Option 3. Reuse after that revokes the device. Tokens are opaque and stored as hashes; access tokens are 15 min JWTs tied to the device.

## Consequences

- Good: No spurious sign-outs; theft is still detected.
- Bad: The client must refresh in one place at a time. Every request reads the device from the database.
