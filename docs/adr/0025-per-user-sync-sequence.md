# 0025. Per-user sync sequence

- Status: accepted
- Date: 2026-11-29

## Context and problem

A pull cursor must never skip a record. PostgreSQL sequences are assigned before commit, so a higher number can become visible before a lower one.

## Considered options

1. A global sequence
2. Device timestamps
3. A counter per user, incremented under a row lock

## Decision

Option 3, with pulls bounded by the counter read first. Details in [design 001](../design/001-sync.md).

## Consequences

- Good: Commit order equals sequence order; proven by a two-connection test.
- Bad: Pushes of one user are serialized.
