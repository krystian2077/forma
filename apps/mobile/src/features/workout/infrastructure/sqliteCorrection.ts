import { LocalDate } from '@/core/domain/LocalDate';
import { and, asc, eq, isNull } from 'drizzle-orm';

import type { IdGenerator } from '@/core/application/IdGenerator';
import { createId } from '@/core/domain/Id';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { sessionExercises, sessions, sets } from '@/platform/db/schema/training';

import type { CorrectionRepository, FinishedExercise } from '../application/correction';
import type { StoredSet } from '../application/workout';
import type { CorrectedExercise, CorrectedSet, Correction } from '../domain/correction';
import { draftOf, emptyDraft, loadOf, type DraftShape, type Side } from '../domain/setDraft';
import type { SetId } from '../domain/Session';
import { exercisePlan, setTypeOf } from './exercisePlans';
import { createSqliteSessionRepository } from './sqliteSessionRepository';
import { toEntries, toStoredSets } from './storedSets';

type SessionRow = typeof sessions.$inferSelect;
type ExerciseRow = typeof sessionExercises.$inferSelect;

const MILLISECONDS = 1000;

/** What was done decides, not the plan: a set with two sides stays a set with two sides. */
function shapeOf(planned: DraftShape | null, done: readonly StoredSet[]): DraftShape | null {
  if (!planned || done.length === 0) return planned;
  const loads = new Set(done.map(({ values }) => loadOf(values)));
  // One table has one heading; sets done in different ways can only be looked at.
  if (loads.size > 1) return null;
  const [load = 'none'] = loads;
  const own = planned.kind === 'bodyweight' ? { load } : {};
  return {
    ...planned,
    ...own,
    isUnilateral: done.some(({ values }) => values.both === undefined),
  };
}

function toCorrected(shape: DraftShape | null, set: StoredSet): CorrectedSet {
  const { ids, isWarmup, position, values } = set;
  return {
    key: Object.values(ids).join(),
    ids,
    isWarmup,
    position,
    draft: shape ? draftOf(shape, values) : emptyDraft({ kind: 'reps_only', isUnilateral: false }),
  };
}

class SqliteCorrection implements CorrectionRepository {
  private readonly entries;

  constructor(
    private readonly local: LocalDatabase,
    private readonly ids: IdGenerator,
  ) {
    this.entries = createSqliteSessionRepository(local);
  }

  private get db() {
    return this.local.db;
  }

  load(id: string): Correction | null {
    const row = this.sessionRow(id);
    if (!row) return null;
    return {
      id,
      name: row.name_snapshot,
      startedAt: new Date(row.started_at),
      seconds: row.duration_s,
      exercises: this.exerciseRows(id).map((exercise) => this.toExercise(exercise)),
      active: null,
    };
  }

  describe(exerciseId: string) {
    const setType = setTypeOf(this.db, exerciseId);
    if (!setType) return null;
    const { name, shape } = exercisePlan(this.db, { exerciseId, setType, item: undefined });
    return { name, shape };
  }

  save: CorrectionRepository['save'] = (correction, exercises, known) => {
    this.local.transaction(() => {
      const row = this.sessionRow(correction.id);
      if (!row) return;
      exercises.forEach((one, position) => this.saveExercise(correction, one, position));
      this.removeGone(exercises, known);
      this.saveSession(row, correction);
    });
  };

  remove(id: string): void {
    this.local.transaction(() => {
      for (const { id: exercise } of this.exerciseRows(id)) {
        this.setRows(exercise).forEach((set) => this.local.remove('sets', set.id));
        this.local.remove('session_exercises', exercise);
      }
      this.local.remove('sessions', id);
    });
  }

  private saveExercise(correction: Correction, one: FinishedExercise, position: number): void {
    const { exercise, sets: done } = one;
    // An exercise that was added and never done leaves no trace.
    if (exercise.isNew && done.length === 0) return;
    if (exercise.isNew) this.addExercise(correction, exercise, position);
    else this.moveExercise(exercise.key, position);
    for (const { set, values } of done) {
      if (!exercise.shape) continue;
      const ids = Object.fromEntries(
        Object.keys(values).map((side) => [side, set.ids[side as Side] ?? this.newSetId()]),
      );
      const stored = { ...set, values, ids, completedAt: this.completedAt(set, correction) };
      toEntries(createId(exercise.key), stored).forEach((entry) => this.entries.saveSet(entry));
    }
  }

  private addExercise(correction: Correction, exercise: CorrectedExercise, position: number): void {
    this.local.save('session_exercises', exercise.key, {
      created_at: correction.startedAt.getTime(),
      session_id: correction.id,
      exercise_id: exercise.exerciseId,
      position,
      plan_item_id: null,
      skipped: false,
      set_type: setTypeOf(this.db, exercise.exerciseId) ?? 'weight_reps',
    });
  }

  private moveExercise(key: string, position: number): void {
    const row = this.db.select().from(sessionExercises).where(eq(sessionExercises.id, key)).get();
    if (!row || row.position === position) return;
    const { id: _, updated_at, deleted_at, version, ...payload } = row;
    this.local.save('session_exercises', key, { ...payload, position });
  }

  private removeGone(exercises: readonly FinishedExercise[], known: readonly SetId[]): void {
    const kept = new Set(
      exercises.flatMap(({ exercise, sets: done }) =>
        // Sets of a kind that cannot be corrected yet were not touched.
        exercise.shape
          ? done.flatMap(({ set }) => Object.values(set.ids))
          : exercise.sets.flatMap(({ ids }) => Object.values(ids)),
      ),
    );
    known.filter((id) => !kept.has(id)).forEach((id) => this.local.remove('sets', id));
    const touched = exercises.find(({ exercise }) => !exercise.isNew)?.exercise.key;
    if (touched) this.entries.refreshTotals(createId(touched));
  }

  private saveSession(before: SessionRow, { startedAt, seconds, id }: Correction): void {
    // The totals changed meanwhile.
    const { id: _, updated_at, deleted_at, version, ...payload } = this.sessionRow(id) ?? before;
    const started_at = startedAt.getTime();
    this.local.save('sessions', id, {
      ...payload,
      started_at,
      ended_at: started_at + seconds * MILLISECONDS,
      duration_s: seconds,
      // The day as the person saw it then; only a new start, not another time zone today, moves it.
      local_date:
        started_at === payload.started_at
          ? payload.local_date
          : LocalDate.fromInstant(startedAt).toString(),
    });
  }

  private toExercise(row: ExerciseRow): CorrectedExercise {
    const { id: key, exercise_id: exerciseId, set_type: setType } = row;
    const done = toStoredSets(this.setRows(key));
    const plan = exercisePlan(this.db, { exerciseId, setType, item: undefined });
    const shape = shapeOf(plan.shape, done);
    return {
      key,
      exerciseId,
      name: plan.name,
      isNew: false,
      shape,
      sets: done.map((set) => toCorrected(shape, set)),
    };
  }

  private completedAt({ ids }: CorrectedSet, { startedAt }: Correction): Date {
    const id = Object.values(ids)[0];
    const row = id && this.db.select().from(sets).where(eq(sets.id, id)).get();
    return row ? new Date(row.completed_at) : startedAt;
  }

  private newSetId(): SetId {
    return createId(this.ids.next());
  }

  private sessionRow(id: string): SessionRow | undefined {
    return this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, id), eq(sessions.status, 'finished'), isNull(sessions.deleted_at)))
      .get();
  }

  private exerciseRows(sessionId: string): ExerciseRow[] {
    return this.db
      .select()
      .from(sessionExercises)
      .where(and(eq(sessionExercises.session_id, sessionId), isNull(sessionExercises.deleted_at)))
      .orderBy(asc(sessionExercises.position))
      .all();
  }

  private setRows(exercise: string) {
    return this.db
      .select()
      .from(sets)
      .where(and(eq(sets.session_exercise_id, exercise), isNull(sets.deleted_at)))
      .orderBy(asc(sets.is_warmup), asc(sets.position))
      .all();
  }
}

export const createSqliteCorrection = (
  local: LocalDatabase,
  ids: IdGenerator,
): CorrectionRepository => new SqliteCorrection(local, ids);
