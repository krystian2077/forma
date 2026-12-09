import type { SetDraft, SetValues } from '@/features/workout';

import type { SetNeeds } from '../domain/fitSet';

const fieldsOf = (draft: SetDraft): readonly string[] =>
  Object.keys(draft.cells).map((cell) => cell.slice(cell.indexOf('.') + 1));

/** What the set being typed takes; null for a set of time or distance, which is not said aloud. */
export function needsOf(draft: SetDraft | null): SetNeeds | null {
  if (!draft) return null;
  const fields = fieldsOf(draft);
  if (fields.includes('time') || fields.includes('km')) return null;
  return { kg: fields.includes('kg'), reps: fields.includes('reps') };
}

const isPerSide = (draft: SetDraft): boolean =>
  Object.keys(draft.cells).some((cell) => cell.startsWith('left.'));

/** The side still empty once this one is said; null when nothing would be left. */
export function sideLeft(draft: SetDraft | null): 'left' | 'right' | 'both' | null {
  if (!draft || !isPerSide(draft)) return null;
  const empty = (side: string) =>
    Object.entries(draft.cells).some(([cell, text]) => cell.startsWith(`${side}.`) && !text);
  const left = empty('left');
  const right = empty('right');
  if (left && right) return 'both';
  return left ? 'left' : right ? 'right' : null;
}

interface Said {
  readonly grams: number | null;
  readonly reps: number;
  readonly side: 'left' | 'right' | null;
}

/** "Lewa…" fills one side of an exercise done per side; otherwise every side gets the same. */
export function valuesOf({ grams, reps, side }: Said, draft: SetDraft): SetValues {
  // Added weight or a band stays what it was: the voice says only the number.
  const load = draft.load === 'added' || draft.load === 'band' ? { load: draft.load } : {};
  const key = side && isPerSide(draft) ? side : 'both';
  return { [key]: { grams, reps, ...load } };
}
