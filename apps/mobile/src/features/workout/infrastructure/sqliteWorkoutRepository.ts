import type { Payload } from '@forma/api';
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';

import { createId } from '@/core/domain/Id';
import type { IsoWeekday } from '@/core/domain/LocalDate';
import { LocalDate } from '@/core/domain/LocalDate';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { planDays, planItems, plans } from '@/platform/db/schema/plan';
import { sessionExercises, sessions, sets } from '@/platform/db/schema/training';
import { workoutProgress } from '@/platform/db/schema/workout';

import type { NewWorkout, WorkoutExercise, WorkoutRepository } from '../application/workout';
import type { SessionId } from '../domain/Session';
import { describeExercise, exercisePlan, setTypeOf } from './exercisePlans';
import { parseProgress } from './parseProgress';
import { createSqliteSessionRepository } from './sqliteSessionRepository';
import { toEntries, toStoredSets } from './storedSets';

type SessionRow = typeof sessions.$inferSelect;

type ExerciseRow = typeof sessionExercises.$inferSelect;

class SqliteWorkoutRepository implements WorkoutRepository {
  private readonly entries;

  constructor(private readonly local: LocalDatabase) {
    this.entries = createSqliteSessionRepository(local);
  }

  private get db() {
    return this.local.db;
  }

  atomically(work: () => void): void {
    this.local.transaction(work);
  }

  blueprint(planDayId: string) {
    const day = this.db
      .select()
      .from(planDays)
      .where(and(eq(planDays.id, planDayId), isNull(planDays.deleted_at)))
      .get();
    const items = day ? this.itemsOf(day.id) : [];
    if (!day || items.length === 0) return null;
    const exercises = items.map((item) =>
      exercisePlan(this.db, { exerciseId: item.exercise_id, setType: item.set_type, item }),
    );
    return { planDayId, name: day.name, exercises };
  }

  freeBlueprint(name: string, exerciseIds: readonly string[]) {
    const exercises = exerciseIds.flatMap((exerciseId) => {
      const setType = setTypeOf(this.db, exerciseId);
      return setType ? [exercisePlan(this.db, { exerciseId, setType, item: undefined })] : [];
    });
    return { planDayId: null, name, exercises };
  }

  append: WorkoutRepository['append'] = (session, { id, exerciseId, at }) => {
    const setType = setTypeOf(this.db, exerciseId);
    if (!setType) return;
    const last = this.db
      .select({ position: sessionExercises.position })
      .from(sessionExercises)
      .where(eq(sessionExercises.session_id, session))
      .orderBy(desc(sessionExercises.position))
      .get();
    this.local.save('session_exercises', id, {
      created_at: at,
      session_id: session,
      exercise_id: exerciseId,
      position: (last?.position ?? -1) + 1,
      plan_item_id: null,
      skipped: false,
      set_type: setType,
    });
  };

  start({ id, date, startedAt, blueprint, exerciseIds }: NewWorkout): void {
    const created_at = startedAt.getTime();
    this.local.transaction(() => {
      this.local.save('sessions', id, {
        created_at,
        plan_day_id: blueprint.planDayId,
        name_snapshot: blueprint.name,
        local_date: date.toString(),
        started_at: created_at,
        status: 'active',
        duration_s: 0,
        total_volume_g: 0,
        total_sets: 0,
        source: 'phone',
      });
      blueprint.exercises.forEach(({ exerciseId, planItemId, setType, superset }, position) => {
        const exercise = exerciseIds[position];
        if (!exercise) throw new Error('Every exercise needs an id');
        this.local.save('session_exercises', exercise, {
          created_at,
          session_id: id,
          exercise_id: exerciseId,
          position,
          plan_item_id: planItemId,
          skipped: false,
          superset_group: superset,
          set_type: setType,
        });
      });
    });
  }

  active() {
    const session = this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.status, 'active'), isNull(sessions.deleted_at)))
      .orderBy(desc(sessions.started_at))
      .get();
    if (!session) return null;
    return {
      id: createId<'Session'>(session.id),
      name: session.name_snapshot,
      startedAt: new Date(session.started_at),
      exercises: this.exercisesOf(session.id),
    };
  }

  saveSet: WorkoutRepository['saveSet'] = (exercise, set) => {
    this.local.transaction(() =>
      toEntries(exercise, set).forEach((entry) => this.entries.saveSet(entry)),
    );
  };

  deleteSet: WorkoutRepository['deleteSet'] = (exercise, set) => {
    this.local.transaction(() => {
      Object.values(set.ids).forEach((id) => this.local.remove('sets', id));
      this.entries.refreshTotals(exercise);
    });
  };

  setSkipped: WorkoutRepository['setSkipped'] = (exercise, skipped) => {
    this.changeExercise(exercise, () => ({ skipped }));
  };

  knows(exerciseId: string): boolean {
    return setTypeOf(this.db, exerciseId) !== null;
  }

  swap: WorkoutRepository['swap'] = (exercise, exerciseId) => {
    this.changeExercise(exercise, (row) => ({
      exercise_id: exerciseId,
      set_type: setTypeOf(this.db, exerciseId) ?? row.set_type,
      swapped_from_id: row.swapped_from_id ?? row.exercise_id,
    }));
  };

  close(id: SessionId, status: 'finished' | 'discarded', at: Date): void {
    const row = this.db.select().from(sessions).where(eq(sessions.id, id)).get();
    if (!row) return;
    // A clock set back during the workout must not make it negative.
    const ended_at = Math.max(row.started_at, at.getTime());
    const duration_s = Math.round((ended_at - row.started_at) / 1000);
    const { id: _, updated_at, deleted_at, version, ...payload } = row;
    this.local.transaction(() => {
      this.local.save('sessions', id, { ...payload, status, ended_at, duration_s });
      this.db.delete(workoutProgress).where(eq(workoutProgress.session_id, id)).run();
    });
  }

  lastValues(exerciseId: string) {
    const last = this.db
      .select({ id: sessionExercises.id })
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
    for (const { id } of last) {
      const first = this.setsOf(id)
        .filter(({ isWarmup }) => !isWarmup)
        .sort((a, b) => a.position - b.position)[0];
      if (first) return first.values;
    }
    return null;
  }

  progress(id: SessionId) {
    const row = this.db
      .select()
      .from(workoutProgress)
      .where(eq(workoutProgress.session_id, id))
      .get();
    return row ? parseProgress(row.data) : null;
  }

  keepProgress: WorkoutRepository['keepProgress'] = (id, progress) => {
    this.db
      .insert(workoutProgress)
      .values({ session_id: id, data: progress })
      .onConflictDoUpdate({ target: workoutProgress.session_id, set: { data: progress } })
      .run();
  };

  plannedDays() {
    const rows = this.db
      .select({ day: planDays, since: plans.start_date })
      .from(planDays)
      .innerJoin(plans, eq(plans.id, planDays.plan_id))
      .where(and(eq(plans.status, 'active'), isNull(plans.deleted_at), isNull(planDays.deleted_at)))
      .orderBy(asc(planDays.position))
      .all();
    return rows.map(({ day, since }) => {
      const items = this.itemsOf(day.id);
      return {
        id: day.id,
        name: day.name,
        weekdays: day.weekdays as IsoWeekday[],
        position: day.position,
        since,
        exercises: items.map((item) => describeExercise(this.db, item.exercise_id).name),
        sets: items.reduce((sum, item) => sum + item.sets, 0),
      };
    });
  }

  finishedSessions() {
    const rows: Pick<SessionRow, 'plan_day_id' | 'local_date'>[] = this.db
      .select({ plan_day_id: sessions.plan_day_id, local_date: sessions.local_date })
      .from(sessions)
      .where(and(eq(sessions.status, 'finished'), isNull(sessions.deleted_at)))
      .all();
    return rows.flatMap(({ plan_day_id: planDayId, local_date: text }) => {
      const date = LocalDate.parse(text);
      return date.ok ? [{ planDayId, date: date.value }] : [];
    });
  }

  private changeExercise(
    id: string,
    change: (row: ExerciseRow) => Partial<Payload<'session_exercises'>>,
  ): void {
    const row = this.db.select().from(sessionExercises).where(eq(sessionExercises.id, id)).get();
    if (!row) return;
    const { id: _, updated_at, deleted_at, version, ...payload } = row;
    this.local.save('session_exercises', id, { ...payload, ...change(row) });
  }

  private itemsOf(dayId: string) {
    return this.db
      .select()
      .from(planItems)
      .where(and(eq(planItems.plan_day_id, dayId), isNull(planItems.deleted_at)))
      .orderBy(asc(planItems.position))
      .all();
  }

  private setsOf(exerciseId: string) {
    const rows = this.db
      .select()
      .from(sets)
      .where(and(eq(sets.session_exercise_id, exerciseId), isNull(sets.deleted_at)))
      .all();
    return toStoredSets(rows);
  }

  private exercisesOf(sessionId: string): WorkoutExercise[] {
    const rows = this.db
      .select()
      .from(sessionExercises)
      .where(and(eq(sessionExercises.session_id, sessionId), isNull(sessionExercises.deleted_at)))
      .orderBy(asc(sessionExercises.position))
      .all();
    // Also items removed from the plan since: a running workout keeps the plan it began with.
    const itemIds = rows.flatMap(({ plan_item_id: id }) => (id ? [id] : []));
    const items = this.db.select().from(planItems).where(inArray(planItems.id, itemIds)).all();
    return rows.map((row) => ({
      ...exercisePlan(this.db, {
        exerciseId: row.exercise_id,
        setType: row.set_type,
        item: items.find(({ id }) => id === row.plan_item_id),
      }),
      id: createId(row.id),
      // As it was when the workout began, whatever happens to the plan meanwhile.
      superset: row.superset_group,
      isSkipped: row.skipped,
      saved: this.setsOf(row.id),
    }));
  }
}

export const createSqliteWorkoutRepository = (local: LocalDatabase): WorkoutRepository =>
  new SqliteWorkoutRepository(local);
