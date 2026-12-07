# 0049. A workout's end always wins; totals are derived on each phone

- Status: accepted
- Date: 2026-12-07

## Context
Sync is last-writer-wins on whole rows (ADR 0002). The full audit (docs/23 §2.1) found that two phones
of one person could disagree for good:
- every saved set re-saved the whole session row from the phone's own copy, `status: 'active'` included,
  so a set saved on phone A after phone B finished the workout made it run again on the server;
- session totals were computed only after a local edit, so sets pulled from the other phone left them
  wrong;
- a change refused with `missing_parent` stayed parked until it was edited again.

## Decision
1. **Totals are derived data.** Each phone computes `total_volume_g` and `total_sets` from its own sets and
   writes them with `LocalDatabase.derive`: no outbox entry, no new `updated_at`. After every pulled page,
   a hook of the sync store (`onApplied`) recomputes the workouts the page touched. A set save no longer
   sends the session row at all.
2. **The end of a workout is monotonic.** `status`, `ended_at` and `duration_s` move from `active` to an
   end, never back. On the server (`apps/sync/batch.py`) a newer row that calls an ended workout running
   keeps the stored end, and an older row that ends a running workout still ends it. The phone applies the
   same rule to pulled rows (`platform/db/sessionEnd.ts`) and tells the server the end again if the server
   had not heard of it. Between two ends the newer one wins as before.
3. **A refused child goes again when its parent arrives.** When the parent is accepted by a push or comes
   in a pull, children parked for `missing_parent` are unparked, at most five times (`attempts`).
   A parent that is deleted counts as missing on the server. What stays parked is counted on the
   Account screen, in the existing copy row, without an alert.

## Considered
- **Field-level merge for every table, or vector clocks:** correct in general, but a protocol change on
  every table for a problem that exists in one field group of one table.
- **Server-computed totals:** one more source of truth that could disagree with the phone, which already
  has every set it shows.
- **Retrying parked changes on a timer:** a loop against a server that has already said no.

## Consequences
- The rule exists three times: server, phone, fake server for tests. `sessionEnd.ts` and `SESSION_END`
  name the same fields; the randomized two-phone test (`composition/twoPhonesWild.test.ts`) fails when
  either side drops it.
- The server keeps whatever totals arrived with the last real change of a session. A web panel must
  compute them from sets (Session 16).
- Ending a workout cannot be undone on another phone by editing it; a deliberate "resume" would need a
  new status.
