import type { Muscle } from '@/core/domain/Muscle';

import { exactMinutesOf } from './planDay';
import { knownOf, restOf, setsOf, toRuled, type Draft, type Known, type Week } from './planDraft';
import type { PlanRequest, PoolExercise } from './planRequest';
import { measureOf, MIN_SETS, type Part } from './planRules';

const MOST_ITEMS = 6;
const FEWEST_SETS = 2;
const MOST_SETS = 5;
const PRIORITY_SETS = 14;
const FEWEST_DAYS = 2;
const FEWEST_ITEMS = 3;
// A minute too long costs more than a set too few: the time is what the person said (docs/22 §3).
const WEIGHTS = { volume: 1, days: 6, balance: 0.6, size: 30, priority: 0.8, sets: 0.01, time: 3 };

/** Minutes over the time asked for, on all days together. */
export const overtime = (week: Week, { minutes, goal }: PlanRequest): number =>
  week.reduce((sum, { items }) => {
    const day = items.map(({ exercise, sets }) => ({ sets, restS: restOf(exercise, goal) }));
    return sum + Math.max(0, exactMinutesOf(day) - minutes);
  }, 0);

/** How far a week is from the rules, and from what the person asked for. Zero is perfect. */
function cost(week: Week, request: PlanRequest, known: Known): number {
  const { parts, push, pull } = measureOf(toRuled(week, request), known);
  const names = Object.keys(parts) as Part[];
  const isStrict = request.goal === 'physique';
  const missing = names.reduce((sum, part) => {
    const { sets, days } = parts[part];
    const volume = isStrict ? Math.max(0, MIN_SETS - sets) * WEIGHTS.volume : 0;
    const often = isStrict ? Math.max(0, FEWEST_DAYS - days) * WEIGHTS.days : 0;
    const isWanted = request.priority.includes(part);
    const wanted = isWanted ? Math.max(0, PRIORITY_SETS - sets) * WEIGHTS.priority : 0;
    return sum + volume + often + wanted;
  }, 0);
  // 0.8 ≤ push / pull ≤ 1.25 in whole numbers.
  const uneven = Math.max(0, 4 * pull - 5 * push, 4 * push - 5 * pull) / 4;
  const empty = week.reduce((sum, { items }) => sum + Math.max(0, FEWEST_ITEMS - items.length), 0);
  const sets = week.flatMap(({ items }) => items).reduce((sum, item) => sum + item.sets, 0);
  const time = overtime(week, request) * WEIGHTS.time;
  return missing + uneven * WEIGHTS.balance + empty * WEIGHTS.size + sets * WEIGHTS.sets + time;
}

const withItems = (week: Week, at: number, items: Draft['items']): Week =>
  week.map((day, index) => (index === at ? { ...day, items } : day));

function changeSets(week: Week, by: number): Week[] {
  return week.flatMap((day, at) =>
    day.items.flatMap((item, index) => {
      const sets = item.sets + by;
      if (sets < FEWEST_SETS || sets > MOST_SETS) return [];
      const items = day.items.map((one, place) => (place === index ? { ...one, sets } : one));
      return [withItems(week, at, items)];
    }),
  );
}

/** A set from one exercise to another of the same day: what fits in the time goes where wanted. */
function moveSet(week: Week): Week[] {
  return week.flatMap((day, at) =>
    day.items.flatMap((from, out) =>
      day.items.flatMap((to, into) => {
        if (out === into || from.sets <= FEWEST_SETS || to.sets >= MOST_SETS) return [];
        const items = day.items.map((one, place) => {
          if (place === out) return { ...one, sets: one.sets - 1 };
          return place === into ? { ...one, sets: one.sets + 1 } : one;
        });
        return [withItems(week, at, items)];
      }),
    ),
  );
}

/** A few of each muscle are enough to choose from. */
const PER_MUSCLE = 2;

function variety(pool: readonly PoolExercise[]): readonly PoolExercise[] {
  const counts = new Map<Muscle, number>();
  return pool.filter(({ primaryMuscles: [main] }) => {
    if (!main) return false;
    const count = counts.get(main) ?? 0;
    counts.set(main, count + 1);
    return count < PER_MUSCLE;
  });
}

const has = ({ items }: Draft, { key }: PoolExercise): boolean =>
  items.some(({ exercise }) => exercise.key === key);

function addExercise(week: Week, pool: readonly PoolExercise[], request: PlanRequest): Week[] {
  return week.flatMap((day, at) =>
    day.items.length >= MOST_ITEMS
      ? []
      : pool
          .filter((one) => !has(day, one))
          .map((exercise) =>
            withItems(week, at, [...day.items, { exercise, sets: setsOf(exercise, request) }]),
          ),
  );
}

function removeExercise(week: Week): Week[] {
  return week.flatMap((day, at) =>
    day.items.length <= FEWEST_ITEMS
      ? []
      : day.items.map((_, index) =>
          withItems(
            week,
            at,
            day.items.filter((_one, place) => place !== index),
          ),
        ),
  );
}

function replaceExercise(week: Week, pool: readonly PoolExercise[]): Week[] {
  return week.flatMap((day, at) =>
    day.items.flatMap((item, index) =>
      pool
        .filter((one) => !has(day, one))
        .map((exercise) =>
          withItems(
            week,
            at,
            day.items.map((one, place) => (place === index ? { ...item, exercise } : one)),
          ),
        ),
    ),
  );
}

const MOST_STEPS = 80;
const ENOUGH = 0.05;

/** Small corrections, the best one first, until nothing gets better (docs/09 §6.1, step 7). */
export function corrected(first: Week, pool: readonly PoolExercise[], request: PlanRequest): Week {
  const known = knownOf(pool);
  const choice = variety(pool);
  const better = (weeks: readonly Week[], than: number) =>
    weeks.reduce<{ week: Week | null; value: number }>(
      (best, week) => {
        const value = cost(week, request, known);
        return value < best.value - ENOUGH ? { week, value } : best;
      },
      { week: null, value: than },
    );
  let current = first;
  for (let step = 0; step < MOST_STEPS; step += 1) {
    const value = cost(current, request, known);
    const fewer = [...changeSets(current, -1), ...removeExercise(current)];
    const simple = better([...changeSets(current, 1), ...fewer, ...moveSet(current)], value);
    // Another exercise changes more than another set, so it has to be worth it.
    const found = simple.week
      ? simple
      : better(
          [...addExercise(current, choice, request), ...replaceExercise(current, choice)],
          value,
        );
    if (!found.week) break;
    current = found.week;
  }
  return current;
}
