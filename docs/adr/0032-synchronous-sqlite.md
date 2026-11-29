# 0032. Synchronous expo-sqlite with Drizzle

- Status: accepted
- Date: 2026-11-29

## Context and problem

A set must be stored before the interface shows it as done, and the app needs typed queries and migrations.

## Considered options

1. expo-sqlite with Drizzle, synchronous
2. expo-sqlite with Drizzle, asynchronous
3. WatermelonDB or Realm

## Decision

Option 1. A synchronous transaction cannot interleave with another write. Migrations from drizzle-kit are embedded in a TypeScript file, so Babel and Metro need no plugins. Tests run the same queries on better-sqlite3.

## Consequences

- Good: Simple transactions; the saved accent is known before the first frame.
- Bad: A long transaction blocks JavaScript, so pulled pages are applied in slices.
