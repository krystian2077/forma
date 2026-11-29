# 0034. One database file per account

- Status: accepted
- Date: 2026-11-29

## Context and problem

Two people may sign in on one phone, and signing out must not lose unsent workouts.

## Considered options

1. One file per account
2. One database with user_id in every row
3. Erase on sign-out

## Decision

Option 1 (chosen by the owner).

## Consequences

- Good: Accounts cannot mix by construction; unsent changes survive sign-out.
- Bad: Data stays on the phone until the app is removed.
