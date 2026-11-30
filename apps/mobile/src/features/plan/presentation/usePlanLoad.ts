import { useMemo } from 'react';

import { useExerciseSearch, type Effort } from '@/features/library';

import { usePlan } from './PlanContext';

/** What a week of the plan asks of the muscles. A day without a weekday is done once. */
export function usePlanLoad(): readonly Effort[] {
  const plan = usePlan();
  const exercises = useExerciseSearch().find('');
  return useMemo(() => {
    const known = new Map(exercises.map((one) => [String(one.id), one]));
    return (plan?.days ?? []).flatMap(({ items, weekdays }) =>
      items.flatMap(({ exerciseId, sets, setType }) => {
        const exercise = known.get(exerciseId);
        if (!exercise || setType === 'cardio') return [];
        return [
          {
            main: exercise.primaryMuscles,
            helping: exercise.secondaryMuscles,
            sets: sets * Math.max(1, weekdays.length),
          },
        ];
      }),
    );
  }, [plan, exercises]);
}
