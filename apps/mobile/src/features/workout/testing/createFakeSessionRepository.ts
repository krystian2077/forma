import type { SessionRepository } from '../application/SessionRepository';
import type { SessionExercise, SessionSummary, SetEntry } from '../domain/Session';
import { Weight } from '@/core/domain/Weight';

import { sessionTotals } from '../domain/sessionTotals';

const SIDES = ['both', 'left', 'right'];

/** For tests of use cases; held to the same contract as the SQLite one. */
export function createFakeSessionRepository(): SessionRepository {
  const sessions = new Map<string, SessionSummary>();
  const exercises = new Map<string, SessionExercise>();
  const entries = new Map<string, SetEntry>();

  const placeOf = ({ sessionExerciseId }: SetEntry) =>
    exercises.get(sessionExerciseId)?.position ?? 0;
  const setsOf: SessionRepository['setsOf'] = (id) =>
    [...entries.values()]
      .filter((entry) => exercises.get(entry.sessionExerciseId)?.sessionId === id)
      .sort(
        (a, b) =>
          placeOf(a) - placeOf(b) ||
          a.position - b.position ||
          SIDES.indexOf(a.side) - SIDES.indexOf(b.side),
      );

  const refresh = (id: string): void => {
    const session = sessions.get(id);
    if (session) sessions.set(session.id, { ...session, ...sessionTotals(setsOf(session.id)) });
  };

  return {
    start: (session) =>
      void sessions.set(session.id, { ...session, status: 'active', volume: Weight.zero, sets: 0 }),
    addExercise(exercise) {
      if (!sessions.has(exercise.sessionId)) throw new Error('No session');
      exercises.set(exercise.id, exercise);
    },
    saveSet(entry) {
      const exercise = exercises.get(entry.sessionExerciseId);
      const session = exercise && sessions.get(exercise.sessionId);
      if (!session) throw new Error('No session');
      entries.set(entry.id, entry);
      sessions.set(session.id, { ...session, ...sessionTotals(setsOf(session.id)) });
    },
    refreshTotals(id) {
      refresh(exercises.get(id)?.sessionId ?? '');
    },
    refreshTotalsOf(ids) {
      for (const id of ids) refresh(id);
    },
    find: (id) => sessions.get(id) ?? null,
    setsOf,
  };
}
