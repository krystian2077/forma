import { and, eq, gte, isNotNull, isNull } from 'drizzle-orm';

import { LocalDate } from '@/core/domain/LocalDate';
import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';
import {
  bestMax,
  bySession,
  isTwiceBelow,
  isReadyForMore,
  performances,
  wholeLifts,
  type HistoryRepository,
} from '@/features/history';
import { loadOf, partOfMuscle, type ExerciseCatalog } from '@/features/library';
import type { PlanDay, PlanStore } from '@/features/plan';
import {
  createSqliteProposals,
  ProposalStore,
  type Facts,
  type PlanAccess,
  type Planned,
  type Session,
} from '@/features/proposals';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { sessionExercises, sessions } from '@/platform/db/schema/training';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly plan: PlanStore;
  readonly history: HistoryRepository;
  readonly catalog: ExerciseCatalog;
  readonly isReturning: () => boolean;
}

type Item = PlanDay['items'][number];
/** The exercise at every place of the current plan. */
type Places = ReadonlyMap<string, string>;
type Workouts = ReturnType<typeof bySession>;

const DAY_MS = 86_400_000;
const SWAPS_DAYS = 28;

function mostFrequent<Value>(values: readonly (Value | null)[]): Value | null {
  const count = (one: Value | null) => values.filter((other) => other === one).length;
  return [...values].sort((a, b) => count(b) - count(a))[0] ?? null;
}

/** Joins the plan, the history and the library: proposals know none of them. */
export function createProposals(deps: Dependencies): ProposalStore {
  const { local, ids, clock, plan, history, catalog, isReturning } = deps;

  const daysAgo = (date: string): number => {
    const parsed = LocalDate.parse(date);
    return parsed.ok ? parsed.value.daysUntil(LocalDate.fromInstant(clock.now())) : 0;
  };

  /**
   * What was done at this place in the plan, and wherever else the plan has no place of the
   * exercise (a free workout, an older plan, a swap for today). Two days of one exercise with
   * different ranges have different goals (docs/23 §4).
   */
  const setsOf = ({ id, exerciseId }: Item, places: Places) =>
    history
      .setsOf(exerciseId)
      .filter(({ itemId }) => !itemId || itemId === id || places.get(itemId) !== exerciseId);

  const placesOf = (days: readonly PlanDay[]): Places =>
    new Map(days.flatMap(({ items }) => items.map(({ id, exerciseId }) => [id, exerciseId])));

  function plannedOf(item: Item, dayName: string, places: Places): Planned[] {
    const exercise = catalog.find(item.exerciseId);
    if (!exercise) return [];
    const [main] = exercise.primaryMuscles;
    const done = bySession(performances(setsOf(item, places)));
    return [
      {
        itemId: item.id,
        exerciseId: item.exerciseId,
        name: exercise.shortName,
        dayName,
        sets: item.sets,
        part: main ? partOfMuscle(main) : null,
        equipment: exercise.equipment,
        sessions: sessionsOf(done),
        ready: readyOf(item, done),
        leastReps: leastOf(done),
        body: wholeLifts(done.at(-1) ?? [])[0]?.body ?? 0,
        fromReps: item.reps?.[0] ?? null,
        below: belowOf(item, done),
      },
    ];
  }

  function sessionsOf(workouts: Workouts): readonly Session[] {
    return workouts.flatMap((done) => {
      const lifts = wholeLifts(done);
      const [first] = lifts;
      if (!first) return [];
      return [
        {
          date: first.date,
          daysAgo: daysAgo(first.date),
          max: bestMax(lifts, 'epley') ?? 0,
          grams: Math.max(...lifts.map(({ grams }) => grams)),
          totalReps: done.reduce((sum, { totalReps }) => sum + totalReps, 0),
        },
      ];
    });
  }

  function readyOf({ sets, reps }: Item, workouts: Workouts): Planned['ready'] {
    if (!reps) return null;
    const target = { sets, mostReps: reps[1] };
    return isReadyForMore(workouts.at(-1) ?? [], target) ? { sets, reps: reps[1] } : null;
  }

  function leastOf(workouts: Workouts): number | null {
    const lifts = wholeLifts(workouts.at(-1) ?? []);
    const isOne = lifts.every(({ grams }) => grams === lifts[0]?.grams);
    return isOne && lifts.length > 0 ? Math.min(...lifts.map(({ reps }) => reps)) : null;
  }

  const belowOf = ({ sets, reps }: Item, workouts: Workouts): Planned['below'] =>
    reps && isTwiceBelow(workouts, { sets, leastReps: reps[0] }) ? reps[0] : null;

  function load(days: readonly PlanDay[]) {
    return loadOf(
      days.flatMap(({ items, weekdays }) =>
        items.flatMap(({ exerciseId, sets }) => {
          const exercise = catalog.find(exerciseId);
          if (!exercise) return [];
          const { primaryMuscles: main, secondaryMuscles: helping } = exercise;
          return [{ main, helping, sets: sets * Math.max(1, weekdays.length) }];
        }),
      ),
    );
  }

  function swaps(): Facts['swaps'] {
    const rows = local.db
      .select({
        from: sessionExercises.swapped_from_id,
        to: sessionExercises.exercise_id,
        itemId: sessionExercises.plan_item_id,
      })
      .from(sessionExercises)
      .innerJoin(sessions, eq(sessions.id, sessionExercises.session_id))
      .where(
        and(
          isNotNull(sessionExercises.swapped_from_id),
          isNull(sessionExercises.deleted_at),
          isNull(sessions.deleted_at),
          eq(sessions.status, 'finished'),
          gte(sessions.started_at, clock.now().getTime() - SWAPS_DAYS * DAY_MS),
        ),
      )
      .all();
    const pairs = [...new Set(rows.map(({ from, to }) => `${from} ${to}`))];
    return pairs.flatMap((pair) => {
      const [from = '', to = ''] = pair.split(' ');
      const exercise = catalog.find(to);
      if (!exercise) return [];
      const same = rows.filter((row) => row.from === from && row.to === to);
      const itemId = mostFrequent(same.map((row) => row.itemId));
      return [{ from, itemId, to: { id: to, name: exercise.shortName }, times: same.length }];
    });
  }

  function facts(): Omit<Facts, 'sinceLighterWeek'> {
    const current = plan.plan();
    const days = current?.days ?? [];
    const begun = current?.createdAt ?? clock.now().getTime();
    const places = placesOf(days);
    return {
      isReturning: isReturning(),
      items: days.flatMap(({ items, name }) =>
        items.flatMap((item) => plannedOf(item, name, places)),
      ),
      planId: current?.id ?? '',
      planDays: Math.floor((clock.now().getTime() - begun) / DAY_MS),
      load: load(days),
      swaps: swaps(),
    };
  }

  /** The whole item is kept, so that bringing it back does not depend on what was changed. */
  const changing = (itemId: string, change: () => void) => {
    const before = plan.item(itemId);
    if (!before) return null;
    change();
    return { ...before };
  };
  const access: PlanAccess = {
    addSets: (itemId, by) =>
      changing(itemId, () =>
        plan.changeItem(itemId, { sets: (plan.item(itemId)?.sets ?? 0) + by }),
      ),
    replace: (itemId, exerciseId) => changing(itemId, () => void plan.replace(itemId, exerciseId)),
    bringBack: (itemId, undo) => plan.changeItem(itemId, undo as Partial<Item>),
  };

  const store = new ProposalStore({
    repository: createSqliteProposals({ local, ids }),
    plan: access,
    facts,
    lastDone: (itemId) => {
      const item = plan.item(itemId);
      return item
        ? (setsOf(item, placesOf(plan.plan()?.days ?? [])).at(-1)?.startedAt ?? null)
        : null;
    },
    now: () => clock.now().getTime(),
  });
  plan.subscribe(store.refresh);
  return store;
}
