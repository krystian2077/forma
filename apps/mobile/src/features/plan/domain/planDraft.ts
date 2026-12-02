import type { DayKind, Goal, PlanRequest, PoolExercise } from './planRequest';
import type { RuledProgram, violations } from './planRules';

/** A day while it is being put together. */
export interface Draft {
  readonly kind: DayKind;
  readonly items: readonly { readonly exercise: PoolExercise; readonly sets: number }[];
}

export type Week = readonly Draft[];

export const setsOf = ({ isCompound }: PoolExercise, { goal, minutes }: PlanRequest): number => {
  if (goal === 'strength') return isCompound ? 4 : 3;
  return goal === 'fitness' && minutes === 45 ? 2 : 3;
};

export function repsOf(
  { isCompound, setType }: PoolExercise,
  goal: Goal,
): readonly [number, number] {
  if (goal === 'fitness') return [10, 15];
  // Four to six only with a weight that can be made heavy; push-ups cannot.
  if (goal === 'strength' && isCompound && setType === 'weight_reps') return [4, 6];
  return isCompound || goal === 'strength' ? [8, 12] : [10, 15];
}

export function restOf({ isCompound }: PoolExercise, goal: Goal): number {
  if (goal === 'strength') return isCompound ? 180 : 120;
  return goal === 'fitness' ? 60 : isCompound ? 150 : 90;
}

export function toRuled(week: Week, { goal }: PlanRequest): RuledProgram {
  return {
    goal,
    days_per_week: week.length,
    equipment: [
      ...new Set(week.flatMap(({ items }) => items.map(({ exercise }) => exercise.equipment))),
    ],
    days: week.map(({ items }, index) => ({
      key: String(index),
      items: items.map(({ exercise, sets }) => ({
        exercise: exercise.key,
        sets,
        reps: repsOf(exercise, goal),
      })),
    })),
  };
}

export type Known = Parameters<typeof violations>[1];

export const knownOf = (pool: readonly PoolExercise[]): Known =>
  Object.fromEntries(
    pool.map(({ key, equipment, primaryMuscles, secondaryMuscles }) => [
      key,
      { equipment, primary_muscles: primaryMuscles, secondary_muscles: secondaryMuscles },
    ]),
  );
