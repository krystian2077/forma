import type { Muscle } from '@/core/domain/Muscle';

import type { Exercise } from './Exercise';

export const FOCUSES = ['full', 'legs', 'upper', 'back', 'push', 'arms'] as const;
export type Focus = (typeof FOCUSES)[number];
export const PLACES = ['gym', 'home', 'none'] as const;
export type Place = (typeof PLACES)[number];
export const TIMES = [30, 45, 60, null] as const;
/** Null: as long as it takes. */
export type Minutes = (typeof TIMES)[number];

export interface QuickRequest {
  readonly focus: Focus;
  readonly place: Place;
  readonly minutes: Minutes;
}

export interface QuickItem {
  readonly exercise: Exercise;
  readonly sets: number;
  readonly reps: readonly [number, number];
}

const EQUIPMENT: Readonly<Record<Place, readonly string[] | null>> = {
  gym: null,
  home: ['dumbbell', 'bodyweight'],
  none: ['bodyweight'],
};

/** What a workout has to contain, the most important first. The rest is filled from all of it. */
const NEEDS: Readonly<Record<Focus, readonly (readonly Muscle[])[]>> = {
  full: [
    ['quads', 'glutes'],
    ['chest', 'shoulders_front'],
    ['lats', 'upper_back'],
    ['hamstrings', 'glutes'],
    ['shoulders_side', 'shoulders_rear'],
    ['abs'],
  ],
  legs: [['glutes'], ['quads'], ['hamstrings'], ['abductors'], ['hamstrings'], ['calves']],
  upper: [
    ['lats'],
    ['chest'],
    ['upper_back'],
    ['shoulders_front', 'shoulders_side'],
    ['biceps'],
    ['triceps'],
  ],
  back: [
    ['lats'],
    ['upper_back'],
    ['lats'],
    ['shoulders_rear'],
    ['lower_back', 'traps'],
    ['biceps'],
  ],
  push: [['chest'], ['shoulders_front'], ['chest'], ['shoulders_side'], ['triceps'], ['triceps']],
  arms: [['biceps'], ['triceps'], ['abs'], ['biceps'], ['triceps'], ['abs', 'obliques']],
};

const COUNTS: Readonly<Record<number, number>> = { 30: 4, 45: 5, 60: 6 };
const MOST = 6;
const SETS = 3;
const COMPOUND_REPS: readonly [number, number] = [8, 12];
const ISOLATION_REPS: readonly [number, number] = [10, 15];

export const countOf = (minutes: Minutes): number => COUNTS[minutes ?? 0] ?? MOST;

/** What can be done there, is not too hard, and can already be written down during a workout. */
function poolOf(exercises: readonly Exercise[], place: Place): readonly Exercise[] {
  const equipment = EQUIPMENT[place];
  return exercises
    .filter(
      (one) =>
        !one.isOwn &&
        one.level !== 'advanced' &&
        (one.setType === 'weight_reps' || one.setType === 'reps_only') &&
        (equipment === null || equipment.includes(one.equipment)),
    )
    .sort((a, b) => b.popularity - a.popularity || (a.key < b.key ? -1 : 1));
}

const trains = (exercise: Exercise, muscles: readonly Muscle[]): boolean => {
  const [main] = exercise.primaryMuscles;
  return main !== undefined && muscles.includes(main);
};

const toItem = (exercise: Exercise): QuickItem => ({
  exercise,
  sets: SETS,
  reps: exercise.isCompound ? COMPOUND_REPS : ISOLATION_REPS,
});

/** Compound ones for the first needs, so that the heaviest work comes while one is fresh. */
function pick(
  pool: readonly Exercise[],
  muscles: readonly Muscle[],
  { taken, isEarly }: { taken: readonly Exercise[]; isEarly: boolean },
): Exercise | undefined {
  const fitting = pool.filter((one) => trains(one, muscles) && !taken.includes(one));
  return (isEarly ? fitting.find(({ isCompound }) => isCompound) : undefined) ?? fitting[0];
}

const EARLY = 3;

/** docs/09 §5. The same request gives the same workout. */
export function quickWorkout(
  exercises: readonly Exercise[],
  { focus, place, minutes }: QuickRequest,
): readonly QuickItem[] {
  const pool = poolOf(exercises, place);
  const count = countOf(minutes);
  const needs = NEEDS[focus];
  const taken: Exercise[] = [];
  for (const muscles of needs.slice(0, count)) {
    const found = pick(pool, muscles, { taken, isEarly: taken.length < EARLY });
    if (found) taken.push(found);
  }
  // At home some muscles have no exercise of their own; then the other ones get more.
  const all = needs.flat();
  while (taken.length < count) {
    const more = pick(pool, all, { taken, isEarly: false });
    if (!more) break;
    taken.push(more);
  }
  return taken.map(toItem);
}

/** Another exercise for the same muscle, the next one in order, round and round. */
export function swapped(
  exercises: readonly Exercise[],
  place: Place,
  { items, index }: { readonly items: readonly QuickItem[]; readonly index: number },
): readonly QuickItem[] {
  const current = items[index];
  if (!current) return items;
  const [main] = current.exercise.primaryMuscles;
  const pool = poolOf(exercises, place).filter(
    (one) =>
      main !== undefined &&
      trains(one, [main]) &&
      (one === current.exercise || !items.some(({ exercise }) => exercise.id === one.id)),
  );
  const place_ = pool.findIndex(({ id }) => id === current.exercise.id);
  const next = pool[(place_ + 1) % Math.max(1, pool.length)];
  if (!next) return items;
  return items.map((item, at) => (at === index ? toItem(next) : item));
}
