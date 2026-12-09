import type { Payload, Schemas } from '@forma/api';
import { and, asc, desc, eq, isNull } from 'drizzle-orm';

import type { IdGenerator } from '@/core/application/IdGenerator';
import { LocalDate, type IsoWeekday } from '@/core/domain/LocalDate';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { contentItems } from '@/platform/db/schema/content';
import { planDays, planItems, plans } from '@/platform/db/schema/plan';

import type { ArchivedPlan, Plan, PlanOrigin, PlanRepository } from '../application/ports';
import { minutesOf, type PlanDay, type PlanItem } from '../domain/planDay';
import type { Program } from '../domain/program';
import type { PlanLength } from '../domain/progress';
import { toProgram } from './toProgram';

type PlanRow = typeof plans.$inferSelect;
type DayRow = typeof planDays.$inferSelect;
type ItemRow = typeof planItems.$inferSelect;

interface Dependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
  readonly now: () => number;
  /** Of a plan that somebody makes themselves. */
  readonly ownName: string;
  /** Of the texts of ready plans. */
  readonly language?: () => 'pl' | 'en';
}

const toItem = (row: ItemRow): PlanItem => ({
  id: row.id,
  exerciseId: row.exercise_id,
  setType: row.set_type,
  sets: row.sets,
  reps: row.reps_min !== null && row.reps_max !== null ? [row.reps_min, row.reps_max] : null,
  durationS: row.duration_s,
  distanceM: row.distance_m,
  restS: row.rest_s,
  isUnilateral: row.unilateral,
  superset: row.superset_group,
  warmups: row.warmup_sets,
  note: row.note,
});

const columnsOf = ({ reps, ...item }: PlanItem) => ({
  exercise_id: item.exerciseId,
  set_type: item.setType,
  sets: item.sets,
  reps_min: reps?.[0] ?? null,
  reps_max: reps?.[1] ?? null,
  duration_s: item.durationS,
  distance_m: item.distanceM,
  rest_s: item.restS,
  unilateral: item.isUnilateral,
  superset_group: item.superset,
  warmup_sets: item.warmups,
  note: item.note,
});

/** A ready-made plan with its weeks and the day it was begun; anything else has no length. */
function lengthOf({ source, length_weeks: weeks, start_date: start }: PlanRow): PlanLength | null {
  const startedOn = start ? LocalDate.parse(start) : null;
  if (source !== 'program' || !weeks || weeks <= 0 || !startedOn?.ok) return null;
  return { weeks, startedOn: startedOn.value };
}

const minutesFor = ({ items }: PlanDay) => (items.length > 0 ? minutesOf(items) : null);

const payloadOf = <Row extends { id: string; updated_at: number; version: number }>(row: Row) => {
  const { id: _id, updated_at: _at, version: _version, ...payload } = row;
  return payload as Omit<Row, 'id' | 'updated_at' | 'version'>;
};

/** Are these the columns the row already has? */
const isSame = (row: object | undefined, payload: object): boolean =>
  row !== undefined &&
  Object.entries(payload).every(
    ([key, value]) =>
      JSON.stringify((row as Record<string, unknown>)[key] ?? null) ===
      JSON.stringify(value ?? null),
  );

class SqlitePlan implements PlanRepository {
  constructor(private readonly deps: Dependencies) {}

  private get db() {
    return this.deps.local.db;
  }

  current(): Plan | null {
    const row = this.activePlans()[0];
    if (!row) return null;
    const { id, name, created_at: createdAt } = row;
    return { id, name, createdAt, days: this.daysOf(id).map(this.toDay), length: lengthOf(row) };
  }

  day(id: string): PlanDay | null {
    const row = this.dayRow(id);
    return row && row.deleted_at === null ? this.toDay(row) : null;
  }

  saveDay(day: PlanDay): void {
    this.deps.local.transaction(() => {
      const row = this.dayRow(day.id);
      const planId = row?.plan_id ?? this.activePlans()[0]?.id ?? this.createOwn();
      this.writeDay(day, planId);
    });
  }

  removeDay(id: string): void {
    this.deps.local.transaction(() => {
      this.itemRows(id).forEach((item) => this.deps.local.remove('plan_items', item.id));
      this.deps.local.remove('plan_days', id);
    });
  }

  begin({ name, program }: PlanOrigin, days: readonly PlanDay[], from: LocalDate): void {
    this.deps.local.transaction(() => {
      this.archiveAll();
      const id = this.deps.ids.next();
      this.deps.local.save('plans', id, {
        created_at: this.deps.now(),
        name,
        source: program ? 'program' : 'generated',
        program_id: program?.id ?? null,
        program_version: program?.version ?? null,
        length_weeks: program?.weeks ?? null,
        start_date: from.toString(),
        status: 'active',
      });
      days.forEach((day) => this.writeDay(day, id));
    });
  }

  archived(): readonly ArchivedPlan[] {
    return this.db
      .select()
      .from(plans)
      .where(and(eq(plans.status, 'archived'), isNull(plans.deleted_at)))
      .orderBy(desc(plans.archived_at), desc(plans.id))
      .all()
      .map(({ id, name, archived_at, created_at }) => ({
        id,
        name,
        days: this.daysOf(id).length,
        archivedAt: archived_at ?? created_at,
      }));
  }

  restore(planId: string): void {
    const row = this.db.select().from(plans).where(eq(plans.id, planId)).get();
    if (!row || row.deleted_at !== null || row.status === 'active') return;
    this.deps.local.transaction(() => {
      this.archiveAll();
      const start_date = LocalDate.fromInstant(new Date(this.deps.now())).toString();
      this.savePlan(row, { status: 'active', archived_at: null, start_date });
    });
  }

  keepShared(name: string, days: readonly PlanDay[]): void {
    this.deps.local.transaction(() => {
      const id = this.deps.ids.next();
      const now = this.deps.now();
      this.deps.local.save('plans', id, {
        created_at: now,
        name,
        source: 'shared',
        status: 'archived',
        archived_at: now,
      });
      days.forEach((day) => this.writeDay(day, id));
    });
  }

  item(id: string) {
    const row = this.db
      .select()
      .from(planItems)
      .where(and(eq(planItems.id, id), isNull(planItems.deleted_at)))
      .get();
    const day = row ? this.day(row.plan_day_id) : null;
    return day ? { day } : null;
  }

  programs(): readonly Program[] {
    return this.db
      .select()
      .from(contentItems)
      .where(and(eq(contentItems.kind, 'programs'), eq(contentItems.is_retired, false)))
      .all()
      .map(({ id, data }) =>
        toProgram(id, data as unknown as Schemas['ProgramFile'], this.deps.language?.() ?? 'pl'),
      )
      .sort((a, b) => a.daysPerWeek - b.daysPerWeek || a.name.localeCompare(b.name));
  }

  private activePlans(): PlanRow[] {
    return this.db
      .select()
      .from(plans)
      .where(and(eq(plans.status, 'active'), isNull(plans.deleted_at)))
      .orderBy(desc(plans.updated_at), desc(plans.id))
      .all();
  }

  private daysOf(planId: string): DayRow[] {
    return this.db
      .select()
      .from(planDays)
      .where(and(eq(planDays.plan_id, planId), isNull(planDays.deleted_at)))
      .orderBy(asc(planDays.position), asc(planDays.id))
      .all();
  }

  private dayRow(id: string): DayRow | undefined {
    return this.db.select().from(planDays).where(eq(planDays.id, id)).get();
  }

  private itemRows(dayId: string): ItemRow[] {
    return this.db
      .select()
      .from(planItems)
      .where(and(eq(planItems.plan_day_id, dayId), isNull(planItems.deleted_at)))
      .orderBy(asc(planItems.position), asc(planItems.id))
      .all();
  }

  private readonly toDay = ({ id, name, weekdays }: DayRow): PlanDay => ({
    id,
    name,
    weekdays: weekdays as IsoWeekday[],
    items: this.itemRows(id).map(toItem),
  });

  private writeDay(day: PlanDay, planId: string): void {
    const row = this.dayRow(day.id);
    const alive = row?.deleted_at === null ? row : undefined;
    const last = this.daysOf(planId).at(-1)?.position ?? -1;
    const payload: Payload<'plan_days'> = {
      created_at: row?.created_at ?? this.deps.now(),
      plan_id: planId,
      name: day.name.trim(),
      weekdays: [...day.weekdays],
      position: alive ? alive.position : last + 1,
      estimated_minutes: minutesFor(day),
      rest_default_s: alive ? alive.rest_default_s : null,
    };
    if (!isSame(alive, payload)) this.deps.local.save('plan_days', day.id, payload);
    this.writeItems(day);
  }

  private writeItems({ id, items }: PlanDay): void {
    const before = this.itemRows(id);
    before
      .filter((row) => !items.some((item) => item.id === row.id))
      .forEach((row) => this.deps.local.remove('plan_items', row.id));
    items.forEach((item, position) => {
      const row = before.find((one) => one.id === item.id);
      const created_at = row?.created_at ?? this.deps.now();
      const payload = { created_at, plan_day_id: id, position, ...columnsOf(item) };
      if (!isSame(row, payload)) this.deps.local.save('plan_items', item.id, payload);
    });
  }

  private createOwn(): string {
    const id = this.deps.ids.next();
    this.deps.local.save('plans', id, {
      created_at: this.deps.now(),
      name: this.deps.ownName,
      source: 'own',
      status: 'active',
    });
    return id;
  }

  private archiveAll(): void {
    const change = { status: 'archived', archived_at: this.deps.now() } as const;
    this.activePlans().forEach((row) => this.savePlan(row, change));
  }

  private savePlan(
    row: PlanRow,
    change: Pick<PlanRow, 'status' | 'archived_at'> & Partial<Pick<PlanRow, 'start_date'>>,
  ): void {
    const { deleted_at: _, ...payload } = payloadOf(row);
    this.deps.local.save('plans', row.id, { ...payload, ...change });
  }
}

export const createSqlitePlan = (deps: Dependencies): PlanRepository => new SqlitePlan(deps);
