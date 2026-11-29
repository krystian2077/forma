# 0002. Offline-first SQLite with an outbox

- Status: accepted
- Date: 2026-11-29
- Source: docs/02, T-02

## Context and problem

A set logged in a basement gym without signal must never be lost.

## Considered options

1. SQLite as the source of truth, outbox, last write wins
2. Server as the source of truth with a cache
3. CRDT

## Decision

Option 1: SQLite as the source of truth, outbox, last write wins.

## Consequences

- Good: Every screen works without a network and saving is immediate.
- Bad: Simultaneous edits of one record on two devices lose the older one. Accepted: one user rarely does that.
