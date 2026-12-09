/** What is being typed. Texts, not numbers: "22," is a valid moment of typing (docs/09 §1). */
export type Side = 'both' | 'left' | 'right';
export type Field = 'kg' | 'reps' | 'time' | 'km';
/** What a set of the body weight is done with. */
export type Load = 'none' | 'added' | 'band';
export type CellKey = `${Side}.${Field}`;
export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ',';

export interface DraftShape {
  readonly kind: 'weight_reps' | 'reps_only' | 'bodyweight' | 'time' | 'cardio';
  readonly isUnilateral: boolean;
  /** Only for the body weight. */
  readonly load?: Load;
}

export interface SideValues {
  /** Null in a set of reps only. */
  readonly grams: number | null;
  /** Zero in a set measured by time. */
  readonly reps: number;
  /** What the kilograms are, when they are not the weight itself. */
  readonly load?: Exclude<Load, 'none'>;
  readonly seconds?: number;
  readonly meters?: number;
}

export type SetValues = Readonly<Partial<Record<Side, SideValues>>>;
export type SetTexts = Readonly<Partial<Record<Side, Readonly<Partial<Record<Field, string>>>>>>;

export interface SetDraft {
  readonly cells: Readonly<Partial<Record<CellKey, string>>>;
  readonly active: CellKey;
  /** The next digit replaces the content of the cell. */
  readonly isFresh: boolean;
  readonly load?: Load;
}

export type Step =
  | { readonly kind: 'wait' }
  | { readonly kind: 'save' }
  | {
      readonly kind: 'reps' | 'weight' | 'time' | 'distance' | 'right';
      readonly cell: CellKey;
    };

const COMMA = ',';
const MAX_DIGITS = 3;
const MAX_DECIMALS = 2;
/** "59:59", without the colon. */
const MAX_TIME_DIGITS = 4;
const MINUTE = 60;
const METERS = 1000;
const GRAMS_PER_HUNDREDTH = 10;

export const sidesOf = ({ isUnilateral }: DraftShape): readonly Side[] =>
  isUnilateral ? ['left', 'right'] : ['both'];

const FIELDS: Readonly<Record<DraftShape['kind'], readonly Field[]>> = {
  weight_reps: ['kg', 'reps'],
  reps_only: ['reps'],
  bodyweight: ['reps'],
  time: ['time'],
  cardio: ['time', 'km'],
};

export function fieldsOf({ kind, load = 'none' }: DraftShape): readonly Field[] {
  return kind === 'bodyweight' && load !== 'none' ? FIELDS.weight_reps : FIELDS[kind];
}

const cellsOf = (shape: DraftShape): readonly CellKey[] =>
  sidesOf(shape).flatMap((side) => fieldsOf(shape).map((field) => `${side}.${field}` as const));

const firstCell = (shape: DraftShape): CellKey =>
  `${shape.isUnilateral ? 'left' : 'both'}.${fieldsOf(shape)[0] ?? 'reps'}`;

const orderOf = (draft: SetDraft): readonly CellKey[] => Object.keys(draft.cells) as CellKey[];
const textOf = (draft: SetDraft, cell: CellKey): string => draft.cells[cell] ?? '';
const fieldOf = (cell: CellKey): Field => cell.slice(cell.indexOf('.') + 1) as Field;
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
    ...(shape.load ? { load: shape.load } : {}),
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

const timeAfter = (text: string, key: Key): string | null =>
  key === COMMA || (key === '0' && text === '') || text.length >= MAX_TIME_DIGITS
    ? null
    : text + key;

const AFTER: Readonly<Record<Field, (text: string, key: Key) => string | null>> = {
  kg: kilogramsAfter,
  km: kilogramsAfter,
  reps: repsAfter,
  time: timeAfter,
};

/** "130" is 1:30: the digits fill the clock from the right. */
export function clockText(digits: string): string {
  const padded = digits.padStart(3, '0');
  const minutes = padded.slice(0, -2).replace(/^0+(?=\d)/, '');
  return `${minutes}:${padded.slice(-2)}`;
}

export function press(
  draft: SetDraft,
  key: Key,
): { readonly draft: SetDraft; readonly isRefused: boolean } {
  const before = draft.isFresh ? '' : textOf(draft, draft.active);
  const after = AFTER[fieldOf(draft.active)](before, key);
  return after === null
    ? { draft, isRefused: true }
    : { draft: withText(draft, after), isRefused: false };
}

export const backspace = (draft: SetDraft): SetDraft =>
  withText(draft, textOf(draft, draft.active).slice(0, -1));

export const clearCell = (draft: SetDraft): SetDraft => withText(draft, '');

export const focus = (draft: SetDraft, cell: CellKey): SetDraft =>
  cell === draft.active ? draft : { ...draft, active: cell, isFresh: true };

const STEPS = { kg: 'weight', reps: 'reps', time: 'time', km: 'distance' } as const;

/** A treadmill may not tell the distance. */
const isRequired = (cell: CellKey): boolean => fieldOf(cell) !== 'km';

function stepTo(cell: CellKey, active: CellKey): Step {
  if (sideOf(cell) !== sideOf(active)) return { kind: 'right', cell };
  return { kind: STEPS[fieldOf(cell)], cell };
}

/** What the main button does now, and so what it says. */
export function nextStep(draft: SetDraft): Step {
  const { active } = draft;
  const cells = orderOf(draft);
  if (isRequired(active) && textOf(draft, active) === '') return { kind: 'wait' };
  const missing = cells.find((cell, index) => {
    const isAhead = isRequired(cell) || index > cells.indexOf(active);
    return isAhead && textOf(draft, cell) === '';
  });
  return missing ? stepTo(missing, active) : { kind: 'save' };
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

/** The clock holds at most 59 seconds; more of them are minutes. */
function secondsOf(text: string): number {
  const padded = text.padStart(3, '0');
  return Number(padded.slice(0, -2)) * MINUTE + Number(padded.slice(-2));
}

function timed(draft: SetDraft, side: Side): SideValues | null {
  const time = draft.cells[`${side}.time`];
  if (time === undefined) return null;
  const km = textOf(draft, `${side}.km`);
  const meters = (gramsOf(km) / (GRAMS_PER_HUNDREDTH * 100)) * METERS;
  return {
    grams: null,
    reps: 0,
    seconds: secondsOf(time),
    ...(km ? { meters: Math.round(meters) } : {}),
  };
}

function lifted(draft: SetDraft, side: Side): SideValues {
  const kg = draft.cells[`${side}.kg`];
  const { load = 'none' } = draft;
  return {
    grams: kg === undefined ? null : gramsOf(kg),
    reps: Number(textOf(draft, `${side}.reps`)),
    ...(load === 'none' ? {} : { load }),
  };
}

/** Null while a cell is missing. */
export function valuesOf(draft: SetDraft): SetValues | null {
  const cells = orderOf(draft);
  if (cells.some((cell) => isRequired(cell) && textOf(draft, cell) === '')) return null;
  const sides = new Set(cells.map(sideOf));
  return Object.fromEntries(
    [...sides].map((side) => [side, timed(draft, side) ?? lifted(draft, side)]),
  );
}

/**
 * Puts values in as if they were typed; the first digit will replace them. Values of one side only
 * (said aloud: "lewa…") leave the other side as it was typed.
 */
export function fill(draft: SetDraft, texts: SetTexts): SetDraft {
  const cells = orderOf(draft);
  const isOneSide =
    texts.both === undefined && (texts.left === undefined) !== (texts.right === undefined);
  const filled = cells.map((cell): [CellKey, string] => {
    const side = sideOf(cell);
    const isKept = isOneSide && side !== 'both' && texts[side] === undefined;
    if (isKept) return [cell, textOf(draft, cell)];
    return [cell, (texts[side] ?? texts.both ?? texts.left)?.[fieldOf(cell)] ?? ''];
  });
  const empty = filled.find(([, text]) => text === '')?.[0];
  return {
    ...draft,
    cells: Object.fromEntries(filled),
    active: (isOneSide ? empty : undefined) ?? cells[0] ?? draft.active,
    isFresh: true,
  };
}

export const digitsOf = (seconds: number): string => {
  const minutes = Math.floor(seconds / MINUTE);
  return `${minutes || ''}${String(seconds % MINUTE).padStart(minutes ? 2 : 1, '0')}`;
};

function textsOfSide({ grams, reps, seconds, meters }: SideValues) {
  if (seconds !== undefined) {
    const km = meters === undefined ? {} : { km: kilogramsText(meters) };
    return { time: digitsOf(seconds), ...km };
  }
  return { ...(grams === null ? {} : { kg: kilogramsText(grams) }), reps: String(reps) };
}

/** The same for both sides. */
export const loadOf = ({ both, left }: SetValues): Load => (both ?? left)?.load ?? 'none';

export const textsOf = (values: SetValues): SetTexts =>
  Object.fromEntries(Object.entries(values).map(([side, one]) => [side, textsOfSide(one)]));

const SIGNS = { added: '+', band: '−' } as const;

/** The text of a field as one reads it: "+10", "1:30". */
export function shownText(field: Field, text: string, load: Load = 'none'): string {
  if (text === '') return '';
  if (field === 'time') return clockText(text);
  return field === 'kg' && load !== 'none' ? `${SIGNS[load]}${text}` : text;
}

/** "45 × 12", "+10 × 8", "1:30", "20:00 · 2,6 km" */
export function sideText(values: SideValues): string {
  const { kg, reps, time, km } = textsOfSide(values) as Partial<Record<Field, string>>;
  if (time !== undefined) {
    return [clockText(time), km ? `${km}\u00a0km` : ''].filter(Boolean).join(' · ');
  }
  const shown = kg === undefined ? '' : shownText('kg', kg, values.load);
  return [shown, reps].filter(Boolean).join('\u00a0×\u00a0');
}

export const draftOf = (shape: DraftShape, values: SetValues): SetDraft =>
  fill(emptyDraft(shape), textsOf(values));
