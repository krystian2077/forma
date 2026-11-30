import type { SetId } from './Session';
import {
  backspace,
  clearCell,
  emptyDraft,
  focus,
  press,
  valuesOf,
  type CellKey,
  type DraftShape,
  type Key,
  type SetDraft,
  type SetValues,
  type Side,
} from './setDraft';

export interface CorrectedSet {
  readonly key: string;
  /** Of the stored set; empty for one that was added now. */
  readonly ids: Readonly<Partial<Record<Side, SetId>>>;
  readonly isWarmup: boolean;
  readonly position: number;
  readonly draft: SetDraft;
}

export interface CorrectedExercise {
  readonly key: string;
  readonly exerciseId: string;
  readonly name: string;
  readonly isNew: boolean;
  /** Null for a kind of set that comes with Session 9: it can be looked at, not corrected. */
  readonly shape: DraftShape | null;
  readonly sets: readonly CorrectedSet[];
}

export interface Correction {
  readonly id: string;
  readonly name: string;
  readonly startedAt: Date;
  readonly seconds: number;
  readonly exercises: readonly CorrectedExercise[];
  readonly active: { readonly exercise: string; readonly set: string } | null;
}

const MINUTE = 60;
const LONGEST_S = 24 * 60 * MINUTE;

const isTouched = ({ draft }: CorrectedSet): boolean => Object.values(draft.cells).some(Boolean);

function inExercise(
  correction: Correction,
  key: string,
  change: (exercise: CorrectedExercise) => CorrectedExercise,
): Correction {
  const exercises = correction.exercises.map((one) => (one.key === key ? change(one) : one));
  return { ...correction, exercises };
}

function inActive(correction: Correction, change: (draft: SetDraft) => SetDraft): Correction {
  const { active } = correction;
  if (!active) return correction;
  return inExercise(correction, active.exercise, (exercise) => ({
    ...exercise,
    sets: exercise.sets.map((set) =>
      set.key === active.set ? { ...set, draft: change(set.draft) } : set,
    ),
  }));
}

export function activeDraft({ exercises, active }: Correction): SetDraft | null {
  const exercise = exercises.find(({ key }) => key === active?.exercise);
  return exercise?.sets.find(({ key }) => key === active?.set)?.draft ?? null;
}

export function pressKey(
  correction: Correction,
  key: Key,
): { readonly correction: Correction; readonly isRefused: boolean } {
  const draft = activeDraft(correction);
  if (!draft) return { correction, isRefused: true };
  const result = press(draft, key);
  return {
    correction: inActive(correction, () => result.draft),
    isRefused: result.isRefused,
  };
}

export const erase = (correction: Correction): Correction => inActive(correction, backspace);
export const clear = (correction: Correction): Correction => inActive(correction, clearCell);

export interface Place {
  readonly exercise: string;
  readonly set: string;
  readonly cell: CellKey;
}

/** The first digit in a touched cell replaces what is there, also when it is touched again. */
export function touch(correction: Correction, { exercise, set, cell }: Place): Correction {
  const moved = { ...correction, active: { exercise, set } };
  const other = correction.active?.exercise !== exercise || correction.active.set !== set;
  return inActive(moved, (draft) => {
    const focused = focus(draft, cell);
    return other ? { ...focused, isFresh: true } : focused;
  });
}

export const stopTyping = (correction: Correction): Correction => ({ ...correction, active: null });

export function removeSet(correction: Correction, exercise: string, set: string): Correction {
  const without = inExercise(correction, exercise, (one) => ({
    ...one,
    sets: one.sets.filter(({ key }) => key !== set),
  }));
  return correction.active?.set === set ? stopTyping(without) : without;
}

/** The new set is the one being typed. */
export function addSet(correction: Correction, exercise: string, key: string): Correction {
  const added = inExercise(correction, exercise, (one) => {
    if (!one.shape) return one;
    const last = one.sets.reduce((max, { position }) => Math.max(max, position), -1);
    const draft = emptyDraft(one.shape);
    const set = { key, ids: {}, isWarmup: false, position: last + 1, draft };
    return { ...one, sets: [...one.sets, set] };
  });
  const isAdded = added.exercises.some(({ sets }) => sets.some((set) => set.key === key));
  return isAdded ? { ...added, active: { exercise, set: key } } : added;
}

export const addExercise = (correction: Correction, exercise: CorrectedExercise): Correction => ({
  ...correction,
  exercises: [...correction.exercises, exercise],
});

export function moveExercise(correction: Correction, from: number, to: number): Correction {
  const moved = correction.exercises[from];
  if (!moved || !correction.exercises[to]) return correction;
  const rest = correction.exercises.filter((one) => one !== moved);
  return { ...correction, exercises: [...rest.slice(0, to), moved, ...rest.slice(to)] };
}

export const startAt = (correction: Correction, startedAt: Date): Correction => ({
  ...correction,
  startedAt,
});

/** A workout lasts between a minute and a day. */
export const lengthen = (correction: Correction, minutes: number): Correction => ({
  ...correction,
  seconds: Math.min(LONGEST_S, Math.max(MINUTE, correction.seconds + minutes * MINUTE)),
});

/** Null while something is half typed. Sets left empty are not sets. */
export function finished(
  correction: Correction,
): readonly { exercise: CorrectedExercise; sets: readonly FinishedSet[] }[] | null {
  const result = correction.exercises.map((exercise) => ({
    exercise,
    sets: exercise.sets.filter(isTouched).map((set) => ({ set, values: valuesOf(set.draft) })),
  }));
  const isComplete = result.every(({ sets }) => sets.every(({ values }) => values !== null));
  return isComplete
    ? result.map(({ exercise, sets }) => ({
        exercise,
        sets: sets.flatMap(({ set, values }) => (values ? [{ set, values }] : [])),
      }))
    : null;
}

export interface FinishedSet {
  readonly set: CorrectedSet;
  readonly values: SetValues;
}
