import { stepDownFor, stepFor } from '@/core/domain/weightStep';

import { kilogramsText, type CellKey, type SetDraft } from './setDraft';

const fieldOf = (cell: CellKey) => cell.split('.')[1];

const grams = (text: string): number | null => {
  const value = Number(text.replace(',', '.'));
  return text === '' || Number.isNaN(value) ? null : Math.round(value * 1000);
};

/** How many grams ± moves the weight being typed by; null when the field holds no weight. */
export function nudgeGrams(draft: SetDraft, by: 1 | -1, equipment: string): number | null {
  const value = fieldOf(draft.active) === 'kg' ? grams(draft.cells[draft.active] ?? '') : null;
  if (value === null) return null;
  return by > 0 ? stepFor(equipment, value) : stepDownFor(equipment, value);
}

/**
 * ± on the field being typed: one step of the equipment (docs/09 §4) or one repetition. An empty
 * field stays empty: there is nothing to change yet, and the fields of a set begin empty on purpose
 * (product rule 3).
 */
export function nudge(draft: SetDraft, by: 1 | -1, equipment: string): SetDraft {
  const { active } = draft;
  const text = draft.cells[active] ?? '';
  const step = nudgeGrams(draft, by, equipment);
  let next: string | null = null;
  if (step !== null) {
    next = kilogramsText(Math.max(0, (grams(text) ?? 0) + by * step));
  } else if (fieldOf(active) === 'reps' && text !== '') {
    next = String(Math.max(0, Number(text) + by));
  }
  return next === null
    ? draft
    : { ...draft, cells: { ...draft.cells, [active]: next }, isFresh: true };
}

/** Whether ± means anything in the field being typed. */
export const canNudge = (draft: SetDraft | null): boolean =>
  draft !== null &&
  ['kg', 'reps'].includes(fieldOf(draft.active) ?? '') &&
  (draft.cells[draft.active] ?? '') !== '';
