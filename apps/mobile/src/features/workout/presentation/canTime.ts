import type { WorkoutView } from '../application/workoutView';

/** An empty field of time: the button begins the set instead of waiting. */
export function canTime(view: WorkoutView | null): boolean {
  const draft = view?.draft;
  if (!view || !draft || view.isEditing || view.exercise.shape?.kind !== 'time') return false;
  return (draft.cells[draft.active] ?? '') === '';
}
