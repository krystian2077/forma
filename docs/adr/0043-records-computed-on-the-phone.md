# 0043. Records are computed on every phone

- Status: accepted
- Date: 2026-11-29

## Context and problem

Records follow from sets. A synchronized table of them would be a second source of truth, and two phones would overwrite each other's answers. A set may change at any time: a correction, another phone, a killed app.

## Considered options

1. Synchronized `records`, written at the end of a workout
2. Computed for every screen
3. A local cache, invalidated by marks made with every write
4. A local cache compared by fingerprints of the sets

## Decision

Option 4. One query gives a fingerprint of the sets of every exercise; those that differ from the stored ones are computed again, giving way to touches after each exercise. Badges are different: "a full week" depends on the plan of that day, so they are stored and synchronized, under ids that are the same on every phone.

## Consequences

- Good: No path can forget to invalidate. A killed app catches up at the next start.
- Good: Raising `RULES` recomputes everything after a change of the rules.
- Bad: The web panel has to compute records on its own.
- Bad: A badge earned by a typing mistake stays.
