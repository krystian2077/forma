# 0011. Short-lived access and rotating refresh tokens

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-11

## Context and problem

Sign in with Apple proves identity once; the API needs a session.

## Considered options

1. 15 min access JWT and 60 day rotating refresh token in secure-store
2. Long-lived token

## Decision

Option 1: 15 min access JWT and 60 day rotating refresh token in secure-store.

## Consequences

- Good: A leaked access token expires quickly.
- Bad: Rotation needs careful offline handling.
