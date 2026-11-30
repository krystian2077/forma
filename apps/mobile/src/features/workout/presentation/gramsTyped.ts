import type { WorkoutView } from '../application/workoutView';
import { typedGrams } from '../domain/setDraft';

function gramsSaved({ rows }: WorkoutView): number | null {
  const last = rows.filter(({ values }) => values !== null).at(-1)?.values;
  return last?.both?.grams ?? last?.left?.grams ?? null;
}

/** The weight being typed; until then the one of the last set. */
export function gramsTyped(view: WorkoutView | null): number | null {
  if (!view) return null;
  const typed = view.draft ? typedGrams(view.draft) : null;
  return typed ?? gramsSaved(view);
}
