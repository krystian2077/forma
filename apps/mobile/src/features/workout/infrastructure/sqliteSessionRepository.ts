import { and, asc, eq, isNull } from 'drizzle-orm';

import { createId } from '@/core/domain/Id';
import { LocalDate } from '@/core/domain/LocalDate';
import { Reps } from '@/core/domain/Reps';
import type { Result } from '@/core/domain/Result';
import { Weight } from '@/core/domain/Weight';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { sessionExercises, sessions, sets } from '@/platform/db/schema/training';

import type { SessionRepository } from '../application/SessionRepository';
import type { SessionExerciseId, SessionId, SetEntry } from '../domain/Session';
import { sessionTotals } from '../domain/sessionTotals';

type SessionRow = typeof sessions.$inferSelect;
type SetRow = typeof sets.$inferSelect;

/** Rows hold only what the domain let through, so a bad value is a programmer error. */
function trusted<T>(result: Result<T, string>): T {
  if (!result.ok) throw new Error(`Corrupted row: ${result.error}`);
  return result.value;
}

const weightOf = (grams: number | null) =>
  grams === null ? null : trusted(Weight.fromGrams(grams));

const toEntry = (row: SetRow): SetEntry => ({
  id: createId(row.id),
  sessionExerciseId: createId(row.session_exercise_id),
  position: row.position,
  side: row.side,
  isWarmup: row.is_warmup,
  weight: weightOf(row.weight_g),
  addedWeight: weightOf(row.added_weight_g),
  assistance: weightOf(row.assist_g),
  seconds: row.duration_s,
  meters: row.distance_m,
  reps: row.reps === null ? null : trusted(Reps.of(row.reps)),
  completedAt: new Date(row.completed_at),
});

const toLoad = ({ weight, addedWeight, assistance }: SetEntry) => ({
  weight_g: weight?.grams ?? null,
  added_weight_g: addedWeight?.grams ?? null,
  assist_g: assistance?.grams ?? null,
});

const toSetPayload = (entry: SetEntry) => ({
  created_at: entry.completedAt.getTime(),
  session_exercise_id: entry.sessionExerciseId,
  position: entry.position,
  side: entry.side,
  is_warmup: entry.isWarmup,
  completed_at: entry.completedAt.getTime(),
  ...toLoad(entry),
  reps: entry.reps?.count ?? null,
  duration_s: entry.seconds ?? null,
  distance_m: entry.meters ?? null,
  rpe: entry.rpe ?? null,
});

export function createSqliteSessionRepository(local: LocalDatabase): SessionRepository {
  const { db } = local;

  const rowOf = (id: SessionId): SessionRow | undefined =>
    db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, id), isNull(sessions.deleted_at)))
      .get();

  const ownerOf = (id: SessionExerciseId): SessionRow => {
    const row = db
      .select({ session: sessions })
      .from(sessionExercises)
      .innerJoin(sessions, eq(sessions.id, sessionExercises.session_id))
      .where(eq(sessionExercises.id, id))
      .get();
    if (!row) throw new Error('A set needs an exercise of an existing session');
    return row.session;
  };

  const setsOf = (id: SessionId): SetEntry[] =>
    db
      .select({ entry: sets })
      .from(sets)
      .innerJoin(sessionExercises, eq(sessionExercises.id, sets.session_exercise_id))
      .where(
        and(
          eq(sessionExercises.session_id, id),
          isNull(sets.deleted_at),
          isNull(sessionExercises.deleted_at),
        ),
      )
      .orderBy(asc(sessionExercises.position), asc(sets.position), asc(sets.side))
      .all()
      .map(({ entry }) => toEntry(entry));

  /**
   * Totals are worked out on every phone from its sets and never sent as an edit: saving them as
   * one would carry this phone's whole row, status included, over the end from another phone.
   */
  const deriveTotals = (row: SessionRow): void => {
    const { volume, sets: count } = sessionTotals(setsOf(createId(row.id)));
    if (row.total_volume_g === volume.grams && row.total_sets === count) return;
    local.derive('sessions', row.id, { total_volume_g: volume.grams, total_sets: count });
  };

  const refreshTotals = (exercise: SessionExerciseId): void => deriveTotals(ownerOf(exercise));

  const refreshTotalsOf = (ids: Iterable<SessionId>): void => {
    for (const id of ids) {
      const row = rowOf(id);
      if (row) deriveTotals(row);
    }
  };

  return {
    start({ id, name, date, startedAt }) {
      local.save('sessions', id, {
        created_at: startedAt.getTime(),
        name_snapshot: name,
        local_date: date.toString(),
        started_at: startedAt.getTime(),
        status: 'active',
        duration_s: 0,
        total_volume_g: 0,
        total_sets: 0,
        source: 'phone',
      });
    },

    addExercise({ id, sessionId, exerciseId, position }) {
      const session = rowOf(sessionId);
      if (!session) throw new Error('An exercise needs an existing session');
      local.save('session_exercises', id, {
        created_at: session.created_at,
        session_id: sessionId,
        exercise_id: exerciseId,
        position,
        skipped: false,
        set_type: 'weight_reps',
      });
    },

    saveSet(entry) {
      local.transaction(() => {
        // First the owner: a set without a session must not be written at all.
        ownerOf(entry.sessionExerciseId);
        local.save('sets', entry.id, toSetPayload(entry));
        refreshTotals(entry.sessionExerciseId);
      });
    },

    refreshTotals,

    refreshTotalsOf,

    find(id) {
      const row = rowOf(id);
      if (!row) return null;
      return {
        id,
        name: row.name_snapshot,
        date: trusted(LocalDate.parse(row.local_date)),
        startedAt: new Date(row.started_at),
        status: row.status,
        volume: trusted(Weight.fromGrams(row.total_volume_g)),
        sets: row.total_sets,
      };
    },

    setsOf,
  };
}
