import { eq, inArray } from 'drizzle-orm';

import { createId } from '@/core/domain/Id';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import type { RecordRef } from '@/platform/db/rows';
import { sessionExercises, sets } from '@/platform/db/schema/training';

import type { SessionId } from '../domain/Session';
import { createSqliteSessionRepository } from './sqliteSessionRepository';

const idsIn = (records: readonly RecordRef[], table: RecordRef['table']): string[] =>
  records.filter((record) => record.table === table).map((record) => record.id);

/** The workouts whose sets, exercises or own row just came from another phone. */
function touchedSessions(local: LocalDatabase, records: readonly RecordRef[]): Set<SessionId> {
  const { db } = local;
  const found = new Set(idsIn(records, 'sessions'));
  const exercises = idsIn(records, 'session_exercises');
  if (exercises.length > 0) {
    db.select({ id: sessionExercises.session_id })
      .from(sessionExercises)
      .where(inArray(sessionExercises.id, exercises))
      .all()
      .forEach(({ id }) => found.add(id));
  }
  const setIds = idsIn(records, 'sets');
  if (setIds.length > 0) {
    db.select({ id: sessionExercises.session_id })
      .from(sets)
      .innerJoin(sessionExercises, eq(sessionExercises.id, sets.session_exercise_id))
      .where(inArray(sets.id, setIds))
      .all()
      .forEach(({ id }) => found.add(id));
  }
  return new Set([...found].map((id): SessionId => createId(id)));
}

/** Brings the totals of every workout a pulled page touched up to date, in the same transaction. */
export function createTotalsAfterPull(local: LocalDatabase) {
  const sessions = createSqliteSessionRepository(local);
  return (records: readonly RecordRef[]): void =>
    sessions.refreshTotalsOf(touchedSessions(local, records));
}
