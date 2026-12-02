import { and, desc, eq, isNull } from 'drizzle-orm';

import { LocalDate } from '@/core/domain/LocalDate';
import type { Database } from '@/platform/db/Database';
import { sessionExercises, sessions } from '@/platform/db/schema/training';

import type { StoredSet } from '../application/workout';

/** The first working set of the exercise in its latest finished workout, and the day of it. */
export function lastDone(
  db: Database,
  exerciseId: string,
  setsOf: (sessionExerciseId: string) => readonly StoredSet[],
) {
  const last = db
    .select({ id: sessionExercises.id, startedAt: sessions.started_at })
    .from(sessionExercises)
    .innerJoin(sessions, eq(sessions.id, sessionExercises.session_id))
    .where(
      and(
        eq(sessionExercises.exercise_id, exerciseId),
        eq(sessions.status, 'finished'),
        isNull(sessions.deleted_at),
        isNull(sessionExercises.deleted_at),
      ),
    )
    .orderBy(desc(sessions.started_at))
    .all();
  for (const { id, startedAt } of last) {
    const working = setsOf(id)
      .filter(({ isWarmup }) => !isWarmup)
      .sort((a, b) => a.position - b.position);
    const [first] = working;
    const day = LocalDate.fromInstant(new Date(startedAt));
    if (first) return { values: first.values, day, all: working.map(({ values }) => values) };
  }
  return null;
}
