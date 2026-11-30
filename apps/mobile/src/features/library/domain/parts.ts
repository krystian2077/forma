import type { Muscle } from '@/core/domain/Muscle';

import type { Exercise } from './Exercise';

/** How people look for an exercise (docs/07), in the order of the chips. */
export const PARTS = ['back', 'glutes', 'legs', 'shoulders', 'chest', 'arms', 'abs'] as const;
export type Part = (typeof PARTS)[number];

const MUSCLES: Readonly<Record<Muscle, Part>> = {
  lats: 'back',
  upper_back: 'back',
  traps: 'back',
  lower_back: 'back',
  glutes: 'glutes',
  abductors: 'glutes',
  quads: 'legs',
  hamstrings: 'legs',
  adductors: 'legs',
  calves: 'legs',
  shoulders_front: 'shoulders',
  shoulders_side: 'shoulders',
  shoulders_rear: 'shoulders',
  chest: 'chest',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  abs: 'abs',
  obliques: 'abs',
};

export const partOfMuscle = (muscle: Muscle): Part => MUSCLES[muscle];

/** Null only for an own exercise without a muscle. */
export function partOf({ primaryMuscles }: Pick<Exercise, 'primaryMuscles'>): Part | null {
  const [first] = primaryMuscles;
  return first ? MUSCLES[first] : null;
}

const trains = ({ primaryMuscles }: Exercise, part: Part): boolean =>
  primaryMuscles.some((muscle) => MUSCLES[muscle] === part);

export type Order = 'popular' | 'alphabet';

const byName = (a: Exercise, b: Exercise): number => a.namePl.localeCompare(b.namePl, 'pl');
const byPopularity = (a: Exercise, b: Exercise): number =>
  b.popularity - a.popularity || byName(a, b);

export interface Group {
  /** Null for exercises that name no muscle. */
  readonly part: Part | null;
  readonly exercises: readonly Exercise[];
}

/** With a part chosen also those that train it second to another one. */
export function groupsOf(
  exercises: readonly Exercise[],
  part: Part | null,
  order: Order,
): readonly Group[] {
  const sorted = [...exercises].sort(order === 'popular' ? byPopularity : byName);
  const parts: readonly (Part | null)[] = part ? [part] : [...PARTS, null];
  return parts
    .map((one) => ({
      part: one,
      exercises: sorted.filter((exercise) =>
        part ? trains(exercise, part) : partOf(exercise) === one,
      ),
    }))
    .filter((group) => group.exercises.length > 0);
}
