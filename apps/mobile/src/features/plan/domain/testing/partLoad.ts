import type { GeneratedPlan, PoolExercise } from '../planRequest';
import { measureOf, type Part } from '../planRules';

/** Sets a week that a part of the body gets from a plan. */
export function loadOf({ days }: GeneratedPlan, pool: readonly PoolExercise[], part: Part): number {
  const known = Object.fromEntries(
    pool.map((one) => [
      one.key,
      {
        equipment: one.equipment,
        primary_muscles: one.primaryMuscles,
        secondary_muscles: one.secondaryMuscles,
      },
    ]),
  );
  const program = { goal: 'physique' as const, days_per_week: days.length, equipment: [], days };
  return measureOf(program, known).parts[part].sets;
}
