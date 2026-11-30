import type { HistoryRepository } from '@/features/history';
import type { Effort, Exercise } from '@/features/library';

const WEEK = 7;

type Known = ReadonlyMap<string, Pick<Exercise, 'primaryMuscles' | 'secondaryMuscles'>>;

/** What was really done in seven days of training, the newest workout being the last of them. */
export function doneLoad(
  repository: Pick<HistoryRepository, 'workouts' | 'exercisesOf'>,
  known: Known,
): readonly Effort[] {
  const workouts = repository.workouts();
  const [last] = workouts;
  if (!last) return [];
  const from = last.date.plusDays(1 - WEEK).toString();
  return workouts
    .filter(({ date }) => date.toString() >= from)
    .flatMap(({ id }) => repository.exercisesOf(id))
    .flatMap(({ exerciseId, sets }) => {
      const exercise = known.get(exerciseId);
      if (!exercise) return [];
      // Both sides of one set share its place.
      const places = sets.filter(({ isWarmup }) => !isWarmup).map(({ place }) => place);
      return [
        {
          main: exercise.primaryMuscles,
          helping: exercise.secondaryMuscles,
          sets: new Set(places).size,
        },
      ];
    });
}
