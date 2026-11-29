# 0041. A plain store for the running workout

- Status: accepted
- Date: 2026-11-29

## Context and problem

The set screen needs state outside React that survives a killed app. docs/08 names Zustand.

## Considered options

1. Zustand with persistence
2. A class with `subscribe`, read through `useSyncExternalStore`

## Decision

Option 2. Settings already work this way. Persistence has to share a SQLite transaction with the set, which the middleware of Zustand cannot do.

## Consequences

- Good: No dependency, and tests run the store on a real database.
- Bad: Selectors are ours to write; a row keeps its identity so that only one cell is drawn.
