import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import { LocalDate } from '@/core/domain/LocalDate';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { exerciseRecords } from '@/platform/db/schema/history';
import { planItems } from '@/platform/db/schema/plan';
import { badges, sessionExercises, sessions, sets } from '@/platform/db/schema/training';
import { naturalId } from '@/platform/ids/ids';

import type { HistoryRepository, PastWorkout } from '../application/ports';
import { BADGE_KINDS, type Badge, type BadgeKind } from '../domain/badges';
import type { Target } from '../domain/comparison';
import type { LiftedSet } from '../domain/lifts';
import type { ExerciseRecords } from '../domain/records';
import { bodyOn, weighingsPrint, type Weighing } from '../domain/weighings';

/** Raise after every change of the rules: all records are then computed again. */
const RULES = 2;

type SessionRow = typeof sessions.$inferSelect;
type ItemRow = typeof planItems.$inferSelect;

const isFinished = and(eq(sessions.status, 'finished'), isNull(sessions.deleted_at));
const isAlive = and(isNull(sets.deleted_at), isNull(sessionExercises.deleted_at), isFinished);

function toWorkout(row: SessionRow): PastWorkout[] {
  const date = LocalDate.parse(row.local_date);
  if (!date.ok) return [];
  return [
    {
      id: row.id,
      planDayId: row.plan_day_id,
      name: row.name_snapshot,
      date: date.value,
      startedAt: row.started_at,
      endedAt: row.ended_at ?? row.started_at + row.duration_s * 1000,
      seconds: row.duration_s,
      grams: row.total_volume_g,
      sets: row.total_sets,
    },
  ];
}

const targetOf = (item: ItemRow | undefined, exerciseId: string): Target | null =>
  item?.exercise_id === exerciseId && item.reps_max !== null
    ? { sets: item.sets, mostReps: item.reps_max }
    : null;

const isBadgeKind = (kind: string): kind is BadgeKind =>
  (BADGE_KINDS as readonly string[]).includes(kind);

interface HistoryDependencies {
  readonly local: LocalDatabase;
  readonly userId: string;
  readonly nameOf: (exerciseId: string) => string;
  /** Of the person, the oldest first; what a weighted pull-up lifts besides the belt. */
  readonly bodyWeights: () => readonly Weighing[];
}

class SqliteHistory implements HistoryRepository {
  constructor(private readonly deps: HistoryDependencies) {}

  private get local() {
    return this.deps.local;
  }

  private get db() {
    return this.local.db;
  }

  atomically(work: () => void): void {
    this.local.transaction(work);
  }

  fingerprints() {
    // Sums of times exceed what JavaScript counts exactly, so they leave SQLite as text.
    const times = sql<string>`cast(sum(${sets.updated_at} + ${sessions.updated_at} + ${sessionExercises.updated_at}) as text)`;
    const rows = this.db
      .select({
        id: sessionExercises.exercise_id,
        count: sql<number>`count(*)`,
        times,
      })
      .from(sets)
      .innerJoin(sessionExercises, eq(sessionExercises.id, sets.session_exercise_id))
      .innerJoin(sessions, eq(sessions.id, sessionExercises.session_id))
      .where(isAlive)
      .groupBy(sessionExercises.exercise_id)
      .all();
    const body = weighingsPrint(this.deps.bodyWeights());
    return new Map(
      rows.map(({ id, count, times: sum }) => [id, `${RULES}:${count}:${sum}:${body}`]),
    );
  }

  knownFingerprints() {
    const rows = this.db
      .select({ id: exerciseRecords.exercise_id, fingerprint: exerciseRecords.fingerprint })
      .from(exerciseRecords)
      .all();
    return new Map(rows.map(({ id, fingerprint }) => [id, fingerprint]));
  }

  setsOf(exerciseId: string) {
    return this.liftedSets(eq(sessionExercises.exercise_id, exerciseId)).map(({ set }) => set);
  }

  records(exerciseId: string) {
    const row = this.db
      .select()
      .from(exerciseRecords)
      .where(eq(exerciseRecords.exercise_id, exerciseId))
      .get();
    return row ? (row.data as ExerciseRecords) : null;
  }

  keepRecords(exerciseId: string, fingerprint: string, data: ExerciseRecords): void {
    this.db
      .insert(exerciseRecords)
      .values({ exercise_id: exerciseId, fingerprint, data })
      .onConflictDoUpdate({ target: exerciseRecords.exercise_id, set: { fingerprint, data } })
      .run();
  }

  dropRecords(exerciseId: string): void {
    this.db.delete(exerciseRecords).where(eq(exerciseRecords.exercise_id, exerciseId)).run();
  }

  workout(id: string) {
    const row = this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, id), isFinished))
      .get();
    return row ? (toWorkout(row)[0] ?? null) : null;
  }

  workouts() {
    return this.db
      .select()
      .from(sessions)
      .where(isFinished)
      .orderBy(desc(sessions.started_at), desc(sessions.id))
      .all()
      .flatMap(toWorkout);
  }

  noteOf(sessionId: string) {
    return this.sessionRow(sessionId)?.note ?? '';
  }

  keepNote(sessionId: string, note: string) {
    const row = this.sessionRow(sessionId);
    const text = note.trim();
    if (!row || (row.note ?? '') === text) return;
    const { id, updated_at: _at, version: _version, deleted_at: _deleted, ...payload } = row;
    this.deps.local.save('sessions', id, { ...payload, note: text || null });
  }

  private sessionRow(id: string) {
    return this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, id), isFinished))
      .get();
  }

  exercisesOf(sessionId: string) {
    const rows = this.db
      .select()
      .from(sessionExercises)
      .where(and(eq(sessionExercises.session_id, sessionId), isNull(sessionExercises.deleted_at)))
      .orderBy(asc(sessionExercises.position))
      .all();
    const items = this.itemsOf(rows.map(({ plan_item_id }) => plan_item_id));
    const done = this.liftedSets(eq(sessionExercises.session_id, sessionId));
    return rows.map(({ id, exercise_id: exerciseId, plan_item_id }) => ({
      exerciseId,
      name: this.deps.nameOf(exerciseId),
      target: targetOf(
        items.find((item) => item.id === plan_item_id),
        exerciseId,
      ),
      sets: done.filter((one) => one.parent === id).map(({ set }) => set),
    }));
  }

  nameOf(exerciseId: string): string {
    return this.deps.nameOf(exerciseId);
  }

  favoriteExercise(): string | null {
    const row = this.db
      .select({ id: sessionExercises.exercise_id })
      .from(sets)
      .innerJoin(sessionExercises, eq(sessionExercises.id, sets.session_exercise_id))
      .innerJoin(sessions, eq(sessions.id, sessionExercises.session_id))
      .where(isAlive)
      .groupBy(sessionExercises.exercise_id)
      .orderBy(
        desc(sql`count(distinct ${sessions.id})`),
        desc(sql`max(${sessions.started_at})`),
        asc(sessionExercises.exercise_id),
      )
      .limit(1)
      .get();
    return row?.id ?? null;
  }

  badges() {
    return this.db
      .select()
      .from(badges)
      .where(isNull(badges.deleted_at))
      .orderBy(asc(badges.achieved_at))
      .all()
      .flatMap(({ kind, level, session_id: sessionId, achieved_at: earnedAt }) =>
        isBadgeKind(kind) ? [{ kind, level, sessionId, earnedAt }] : [],
      );
  }

  hasBadge(key: string): boolean {
    const id = this.badgeId(key);
    return this.db.select({ id: badges.id }).from(badges).where(eq(badges.id, id)).get() != null;
  }

  keepBadge({ kind, level, key }: Badge, from: PastWorkout): void {
    this.local.save('badges', this.badgeId(key), {
      created_at: from.endedAt,
      kind,
      level,
      achieved_at: from.endedAt,
      session_id: from.id,
    });
  }

  private badgeId(key: string): string {
    return naturalId(this.deps.userId, 'badges', key);
  }

  /** Also items removed from the plan since: they are what the workout aimed at. */
  private itemsOf(ids: readonly (string | null)[]): ItemRow[] {
    const known = ids.flatMap((id) => (id ? [id] : []));
    return this.db.select().from(planItems).where(inArray(planItems.id, known)).all();
  }

  private liftedSets(where: ReturnType<typeof eq>): { parent: string; set: LiftedSet }[] {
    const rows = this.db
      .select({
        id: sets.id,
        parent: sets.session_exercise_id,
        position: sets.position,
        side: sets.side,
        isWarmup: sets.is_warmup,
        weight: sets.weight_g,
        added: sets.added_weight_g,
        band: sets.assist_g,
        seconds: sets.duration_s,
        meters: sets.distance_m,
        reps: sets.reps,
        rpe: sets.rpe,
        sessionId: sessions.id,
        itemId: sessionExercises.plan_item_id,
        startedAt: sessions.started_at,
        date: sessions.local_date,
      })
      .from(sets)
      .innerJoin(sessionExercises, eq(sessionExercises.id, sets.session_exercise_id))
      .innerJoin(sessions, eq(sessions.id, sessionExercises.session_id))
      .where(and(where, isAlive))
      .orderBy(
        asc(sessions.started_at),
        asc(sessions.id),
        asc(sessionExercises.position),
        asc(sets.position),
        asc(sets.side),
      )
      .all();
    const weighings = this.deps.bodyWeights();
    return rows.map(({ parent, weight, added, band, reps, ...row }) => {
      const body = added === null ? undefined : bodyOn(weighings, row.date);
      return {
        parent,
        set: {
          ...row,
          place: `${parent}:${row.isWarmup ? 'warmup' : 'work'}:${row.position}`,
          grams: added ?? band ?? weight,
          ...(added !== null ? { load: 'added' as const } : {}),
          ...(body !== undefined ? { body } : {}),
          ...(added === null && band !== null ? { load: 'band' as const } : {}),
          reps: reps ?? 0,
        },
      };
    });
  }
}

export const createSqliteHistory = (deps: HistoryDependencies): HistoryRepository =>
  new SqliteHistory(deps);
