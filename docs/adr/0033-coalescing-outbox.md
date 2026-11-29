# 0033. One outbox row per record

- Status: accepted
- Date: 2026-11-29

## Context and problem

Every change must reach the server in its last form, parents before children.

## Considered options

1. Append-only log of changes
2. One row per record, renumbered by each edit

## Decision

Option 2, sent by table order and then by number. An acknowledgement removes a row only if its number has not changed.

## Consequences

- Good: Small; an edit made during a push is never lost.
- Bad: Intermediate versions are not sent; last write wins anyway (0002).
