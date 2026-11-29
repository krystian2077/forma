# 0026. Composite keys per user

- Status: accepted
- Date: 2026-11-29

## Context and problem

Record identifiers come from devices. Nobody may overwrite, probe or attach to another user's record.

## Considered options

1. Global UUID key with checks in services
2. Primary key `(user_id, id)` and foreign keys `(user_id, parent_id)`

## Decision

Option 2. The database enforces isolation even if a service has a bug.

## Consequences

- Good: A whole class of errors does not exist.
- Bad: Django has no composite foreign keys, so they are SQL in a migration, and these models cannot be used in the admin.
