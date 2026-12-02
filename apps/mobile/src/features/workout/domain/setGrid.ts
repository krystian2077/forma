import type { SetValues } from './setDraft';

/** Where a set is: warm-up and working sets are counted apart. */
export interface Slot {
  readonly isWarmup: boolean;
  readonly position: number;
}

export interface SavedSet extends Slot {
  readonly values: SetValues;
}

export interface GridInput {
  /** Working sets in the plan. */
  readonly planned: number;
  /** Added with "+ Seria". */
  readonly extra: number;
  /** Added with "+ Rozgrzewka" and not saved yet. */
  readonly openWarmups: number;
  readonly saved: readonly SavedSet[];
  readonly editing: Slot | null;
}

export interface Row {
  readonly slot: Slot;
  /** The number of a working set, or R. */
  readonly label: string;
  readonly state: 'saved' | 'editing' | 'active' | 'future';
  readonly values: SetValues | null;
}

export type QuickRepeat =
  | { readonly kind: 'set'; readonly number: number; readonly values: SetValues }
  | { readonly kind: 'last'; readonly values: SetValues };

const WARMUP_LABEL = 'R';

export const isSameSlot = (a: Slot | null, b: Slot): boolean =>
  a !== null && a.isWarmup === b.isWarmup && a.position === b.position;

const savedOf = ({ saved }: GridInput, isWarmup: boolean): SavedSet[] =>
  saved.filter((set) => set.isWarmup === isWarmup).sort((a, b) => a.position - b.position);

/** Always after the last one: a deleted set may come back to its own place. */
export const nextPosition = (saved: readonly Slot[], isWarmup: boolean): number =>
  saved
    .filter((set) => set.isWarmup === isWarmup)
    .reduce((next, { position }) => Math.max(next, position + 1), 0);

function openSlots(input: GridInput, isWarmup: boolean): Slot[] {
  const missing = isWarmup
    ? input.openWarmups
    : Math.max(1, input.planned + input.extra) - savedOf(input, false).length;
  const first = nextPosition(input.saved, isWarmup);
  return Array.from({ length: Math.max(0, missing) }, (_, index) => ({
    isWarmup,
    position: first + index,
  }));
}

const isEditing = (input: GridInput): boolean =>
  input.saved.some((set) => isSameSlot(input.editing, set));

/** The set the keypad writes to; null when everything is done. */
export function activeSlot(input: GridInput): Slot | null {
  if (isEditing(input)) return input.editing;
  return openSlots(input, true)[0] ?? openSlots(input, false)[0] ?? null;
}

export const isComplete = (input: GridInput): boolean =>
  openSlots(input, true).length === 0 && openSlots(input, false).length === 0;

export function rowsOf(input: GridInput): readonly Row[] {
  const active = activeSlot(input);
  const editing = isEditing(input) ? input.editing : null;
  const rowsFor = (isWarmup: boolean): Row[] => {
    const label = (index: number) => (isWarmup ? WARMUP_LABEL : String(index + 1));
    const saved = savedOf(input, isWarmup).map(({ values, position }, index): Row => {
      const slot = { isWarmup, position };
      const state = isSameSlot(editing, slot) ? 'editing' : 'saved';
      return { slot, label: label(index), state, values };
    });
    const open = openSlots(input, isWarmup).map((slot, index): Row => {
      const state = isSameSlot(active, slot) ? 'active' : 'future';
      return { slot, label: label(saved.length + index), state, values: null };
    });
    return [...saved, ...open];
  };
  return [...rowsFor(true), ...rowsFor(false)];
}

/** The grid after a deletion. An added row goes away, a planned one waits to be done again. */
export function withoutSlot(input: GridInput, slot: Slot): GridInput {
  const saved = input.saved.filter((set) => !isSameSlot(slot, set));
  if (saved.length === input.saved.length) return input;
  // Below zero the day was made shorter; that stays as it is.
  const extra = slot.isWarmup || input.extra <= 0 ? input.extra : input.extra - 1;
  const editing = isSameSlot(input.editing, slot) ? null : input.editing;
  return { ...input, saved, extra, editing };
}

/** What "Jak seria N" or "Jak ostatnio" would put into the active row. */
export function quickRepeat(input: GridInput, last: SetValues | null): QuickRepeat | null {
  const active = activeSlot(input);
  if (!active || active.isWarmup || isEditing(input)) return null;
  const working = savedOf(input, false);
  const previous = working.at(-1);
  if (previous) return { kind: 'set', number: working.length, values: previous.values };
  return last && { kind: 'last', values: last };
}
