/** What is being typed. Texts, not numbers: "22," is a valid moment of typing (docs/09 §1). */
export type Side = 'both' | 'left' | 'right';
export type Field = 'kg' | 'reps';
export type CellKey = `${Side}.${Field}`;
export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ',';

export interface DraftShape {
  readonly kind: 'weight_reps' | 'reps_only';
  readonly isUnilateral: boolean;
}

export interface SideValues {
  /** Null in a set of reps only. */
  readonly grams: number | null;
  readonly reps: number;
}

export type SetValues = Readonly<Partial<Record<Side, SideValues>>>;
export type SetTexts = Readonly<
  Partial<Record<Side, { readonly kg?: string; readonly reps: string }>>
>;

export interface SetDraft {
  readonly cells: Readonly<Partial<Record<CellKey, string>>>;
  readonly active: CellKey;
  /** The next digit replaces the content of the cell. */
  readonly isFresh: boolean;
}

export type Step =
  | { readonly kind: 'wait' }
  | { readonly kind: 'save' }
  | { readonly kind: 'reps' | 'weight' | 'right'; readonly cell: CellKey };

const COMMA = ',';
const MAX_DIGITS = 3;
const MAX_DECIMALS = 2;
const GRAMS_PER_HUNDREDTH = 10;

const sidesOf = ({ isUnilateral }: DraftShape): readonly Side[] =>
  isUnilateral ? ['left', 'right'] : ['both'];

const fieldsOf = ({ kind }: DraftShape): readonly Field[] =>
  kind === 'weight_reps' ? ['kg', 'reps'] : ['reps'];

const cellsOf = (shape: DraftShape): readonly CellKey[] =>
  sidesOf(shape).flatMap((side) => fieldsOf(shape).map((field) => `${side}.${field}` as const));

const firstCell = ({ kind, isUnilateral }: DraftShape): CellKey =>
  `${isUnilateral ? 'left' : 'both'}.${kind === 'weight_reps' ? 'kg' : 'reps'}`;

const orderOf = (draft: SetDraft): readonly CellKey[] => Object.keys(draft.cells) as CellKey[];
const textOf = (draft: SetDraft, cell: CellKey): string => draft.cells[cell] ?? '';
const fieldOf = (cell: CellKey): Field => (cell.endsWith('kg') ? 'kg' : 'reps');
const sideOf = (cell: CellKey): Side => cell.slice(0, cell.indexOf('.')) as Side;

const withText = (draft: SetDraft, text: string): SetDraft => ({
  ...draft,
  cells: { ...draft.cells, [draft.active]: text },
  isFresh: false,
});

export function emptyDraft(shape: DraftShape): SetDraft {
  const cells = cellsOf(shape);
  return {
    cells: Object.fromEntries(cells.map((cell) => [cell, ''])),
    active: firstCell(shape),
    isFresh: true,
  };
}

/** The text after the key, or null when the key has no place there. */
function kilogramsAfter(text: string, key: Key): string | null {
  const [whole = '', decimals] = text.split(COMMA);
  if (key === COMMA) return decimals === undefined ? `${whole || '0'}${COMMA}` : null;
  if (decimals !== undefined) return decimals.length < MAX_DECIMALS ? text + key : null;
  if (whole === '0') return key;
  return whole.length < MAX_DIGITS ? text + key : null;
}

function repsAfter(text: string, key: Key): string | null {
  if (key === COMMA || (key === '0' && text === '')) return null;
  return text.length < MAX_DIGITS ? text + key : null;
}

export function press(
  draft: SetDraft,
  key: Key,
): { readonly draft: SetDraft; readonly isRefused: boolean } {
  const before = draft.isFresh ? '' : textOf(draft, draft.active);
  const after =
    fieldOf(draft.active) === 'kg' ? kilogramsAfter(before, key) : repsAfter(before, key);
  return after === null
    ? { draft, isRefused: true }
    : { draft: withText(draft, after), isRefused: false };
}

export const backspace = (draft: SetDraft): SetDraft =>
  withText(draft, textOf(draft, draft.active).slice(0, -1));

export const clearCell = (draft: SetDraft): SetDraft => withText(draft, '');

export const focus = (draft: SetDraft, cell: CellKey): SetDraft =>
  cell === draft.active ? draft : { ...draft, active: cell, isFresh: true };

function stepTo(cell: CellKey, active: CellKey): Step {
  if (sideOf(cell) !== sideOf(active)) return { kind: 'right', cell };
  return { kind: fieldOf(cell) === 'reps' ? 'reps' : 'weight', cell };
}

/** What the main button does now, and so what it says. */
export function nextStep(draft: SetDraft): Step {
  if (textOf(draft, draft.active) === '') return { kind: 'wait' };
  const missing = orderOf(draft).find((cell) => textOf(draft, cell) === '');
  return missing ? stepTo(missing, draft.active) : { kind: 'save' };
}

export function moveOn(draft: SetDraft): SetDraft {
  const step = nextStep(draft);
  return 'cell' in step ? focus(draft, step.cell) : draft;
}

/** Whole numbers only: 16,15 · 1000 is not 16150 in floating point. */
function gramsOf(text: string): number {
  const [whole = '', decimals = ''] = text.split(COMMA);
  const hundredths = Number(whole) * 100 + Number(decimals.padEnd(MAX_DECIMALS, '0'));
  return hundredths * GRAMS_PER_HUNDREDTH;
}

export function kilogramsText(grams: number): string {
  const hundredths = Math.round(grams / GRAMS_PER_HUNDREDTH);
  const decimals = String(hundredths % 100)
    .padStart(MAX_DECIMALS, '0')
    .replace(/0+$/, '');
  const whole = String(Math.floor(hundredths / 100));
  return decimals ? `${whole}${COMMA}${decimals}` : whole;
}

/** The weight in the row being typed; the one of the side it is typed for. */
export function typedGrams(draft: SetDraft): number | null {
  const text = draft.cells[`${sideOf(draft.active)}.kg`];
  return text ? gramsOf(text) : null;
}

/** Null while a cell is missing. */
export function valuesOf(draft: SetDraft): SetValues | null {
  const cells = orderOf(draft);
  if (cells.some((cell) => textOf(draft, cell) === '')) return null;
  const sides = new Set(cells.map(sideOf));
  return Object.fromEntries(
    [...sides].map((side) => {
      const kg = draft.cells[`${side}.kg`];
      const grams = kg === undefined ? null : gramsOf(kg);
      return [side, { grams, reps: Number(textOf(draft, `${side}.reps`)) }];
    }),
  );
}

/** Puts values in as if they were typed; the first digit will replace them. */
export function fill(draft: SetDraft, texts: SetTexts): SetDraft {
  const cells = orderOf(draft);
  const filled = cells.map((cell) => {
    const side = texts[sideOf(cell)] ?? texts.both ?? texts.left;
    return [cell, (fieldOf(cell) === 'kg' ? side?.kg : side?.reps) ?? ''] as const;
  });
  return { cells: Object.fromEntries(filled), active: cells[0] ?? draft.active, isFresh: true };
}

export const textsOf = (values: SetValues): SetTexts =>
  Object.fromEntries(
    Object.entries(values).map(([side, { grams, reps }]) => [
      side,
      { ...(grams === null ? {} : { kg: kilogramsText(grams) }), reps: String(reps) },
    ]),
  );

export const draftOf = (shape: DraftShape, values: SetValues): SetDraft =>
  fill(emptyDraft(shape), textsOf(values));
