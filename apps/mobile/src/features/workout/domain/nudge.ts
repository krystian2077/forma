import { kilogramsText, type CellKey, type SetDraft } from './setDraft';

/** One step of the common plates and of a repetition. */
const STEP_G = 2_500;

const fieldOf = (cell: CellKey) => cell.split('.')[1];

const grams = (text: string): number | null => {
  const value = Number(text.replace(',', '.'));
  return text === '' || Number.isNaN(value) ? null : Math.round(value * 1000);
};

/**
 * ± on the field being typed: 2,5 kg or one repetition. An empty field stays empty: there is
 * nothing to change yet, and the fields of a set begin empty on purpose (product rule 3).
 */
export function nudge(draft: SetDraft, by: 1 | -1): SetDraft {
  const { active } = draft;
  const text = draft.cells[active] ?? '';
  const field = fieldOf(active);
  let next: string | null = null;
  if (field === 'kg') {
    const value = grams(text);
    next = value === null ? null : kilogramsText(Math.max(0, value + by * STEP_G));
  } else if (field === 'reps' && text !== '') {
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
