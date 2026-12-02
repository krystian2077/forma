import type { WorkoutView } from '../application/workoutView';

/** "2:1": the number of the working set saved last and its reserve; a string, so it stays equal. */
export function lastWorkingOf(view: WorkoutView | null): string | null {
  if (!view || view.isEditing || view.exercise.isSkipped) return null;
  const working = view.exercise.saved
    .filter(({ isWarmup }) => !isWarmup)
    .sort((a, b) => a.position - b.position);
  const last = working.reduce<(typeof working)[number] | null>(
    (found, set) => (!found || set.completedAt >= found.completedAt ? set : found),
    null,
  );
  if (!last) return null;
  return `${working.indexOf(last) + 1}:${last.reserve ?? ''}`;
}
