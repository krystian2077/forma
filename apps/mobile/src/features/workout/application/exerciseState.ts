import type { Reserve } from '@/core/domain/Reserve';
import type { SetId } from '../domain/Session';
import {
  backspace,
  clearCell,
  draftOf,
  emptyDraft,
  fill,
  focus,
  loadOf,
  moveOn,
  nextStep,
  textsOf,
  valuesOf,
  type CellKey,
  type DraftShape,
  type Load,
  type SetDraft,
  type SetValues,
  type Side,
} from '../domain/setDraft';
import {
  activeSlot,
  isComplete,
  isSameSlot,
  nextPosition,
  withoutSlot,
  type GridInput,
  type Slot,
} from '../domain/setGrid';
import type { ExerciseProgress, StoredSet, WorkoutExercise } from './workout';

/** One exercise of a running workout: what is stored and what is being typed. */
export interface ExerciseState {
  readonly exercise: WorkoutExercise;
  readonly progress: ExerciseProgress;
}

export const NO_PROGRESS: ExerciseProgress = {
  extra: 0,
  openWarmups: 0,
  editing: null,
  draft: null,
  editDraft: null,
};

/** Another exercise in the place: fewer sets than the plan (a lighter week, a shorter day) stay. */
export const swappedProgress = ({ extra }: ExerciseProgress): ExerciseProgress => ({
  ...NO_PROGRESS,
  extra: Math.min(0, extra),
});

export const gridOf = ({ exercise, progress }: ExerciseState): GridInput => ({
  planned: exercise.plannedSets,
  extra: progress.extra,
  openWarmups: progress.openWarmups,
  saved: exercise.saved,
  editing: progress.editing,
});

export const isDone = (state: ExerciseState): boolean =>
  state.exercise.isSkipped || (state.exercise.shape !== null && isComplete(gridOf(state)));

export const patch = (
  state: ExerciseState,
  progress: Partial<ExerciseProgress>,
): ExerciseState => ({ ...state, progress: { ...state.progress, ...progress } });

export const withSaved = (state: ExerciseState, saved: readonly StoredSet[]): ExerciseState => ({
  ...state,
  exercise: { ...state.exercise, saved },
});

const SHAPES = new Map<string, DraftShape>();

/** The same shape is the same object, so the screen does not draw its rows at every key. */
function shapeWith(shape: DraftShape, load: Load): DraftShape {
  const key = `${shape.isUnilateral} ${load}`;
  const known = SHAPES.get(key) ?? { ...shape, load };
  SHAPES.set(key, known);
  return known;
}

/** How a set is typed now. Of the body weight it depends on what one chose, or did the last time. */
export function shapeIn({ exercise, progress }: ExerciseState): DraftShape | null {
  const { shape, saved } = exercise;
  if (shape?.kind !== 'bodyweight') return shape;
  const last = loadOf(saved.at(-1)?.values ?? {});
  return shapeWith(shape, progress.load ?? last);
}

/** Null when nothing can be typed: everything is done, or the kind of set is not known yet. */
export function draftIn(state: ExerciseState): SetDraft | null {
  const shape = shapeIn(state);
  if (!shape || !activeSlot(gridOf(state))) return null;
  const { editing, editDraft, draft } = state.progress;
  return (editing ? editDraft : draft) ?? emptyDraft(shape);
}

export function withDraft(state: ExerciseState, draft: SetDraft): ExerciseState {
  return patch(state, state.progress.editing ? { editDraft: draft } : { draft });
}

export function changeDraft(
  state: ExerciseState,
  change: (draft: SetDraft) => SetDraft,
): ExerciseState {
  const draft = draftIn(state);
  if (!draft) return state;
  const next = change(draft);
  return next === draft ? state : withDraft(state, next);
}

export const edits = {
  backspace: (state: ExerciseState) => changeDraft(state, backspace),
  clear: (state: ExerciseState) => changeDraft(state, clearCell),
  moveOn: (state: ExerciseState) => changeDraft(state, moveOn),
  focus: (state: ExerciseState, cell: CellKey) =>
    changeDraft(state, (draft) => (cell in draft.cells ? focus(draft, cell) : draft)),
  fill: (state: ExerciseState, values: SetValues) =>
    changeDraft(state, (draft) => fill(draft, textsOf(values))),
};

export function startEditing(state: ExerciseState, slot: Slot): ExerciseState {
  const set = state.exercise.saved.find((one) => isSameSlot(slot, one));
  // A set is corrected the way it was done.
  const chosen = set ? patch(state, { load: loadOf(set.values) }) : state;
  const shape = shapeIn(chosen);
  if (!set || !shape) return state;
  return patch(chosen, { editing: slot, editDraft: draftOf(shape, set.values), timing: null });
}

export const stopEditing = (state: ExerciseState): ExerciseState =>
  patch(state, { editing: null, editDraft: null });

/** A weight nobody touched stays exact, even if the keypad could show only a part of it. */
function keepUntouched(typed: SetValues, before: SetValues): SetValues {
  const textsBefore = textsOf(before);
  const textsNow = textsOf(typed);
  return Object.fromEntries(
    Object.entries(typed).map(([key, values]) => {
      const side = key as Side;
      const isSame = textsNow[side]?.kg === textsBefore[side]?.kg;
      const grams = isSame ? (before[side]?.grams ?? values.grams) : values.grams;
      return [side, { ...values, grams }];
    }),
  );
}

interface SaveContext {
  readonly at: Date;
  readonly newId: () => SetId;
}

/** The set the main button would save now, or null when something is missing. */
export function setToSave(state: ExerciseState, { at, newId }: SaveContext): StoredSet | null {
  const draft = draftIn(state);
  const slot = activeSlot(gridOf(state));
  if (!draft || !slot || nextStep(draft).kind !== 'save') return null;
  const values = valuesOf(draft);
  if (!values) return null;
  const before = state.exercise.saved.find((set) => isSameSlot(slot, set));
  if (before) return { ...before, values: keepUntouched(values, before.values) };
  const ids = Object.fromEntries(Object.keys(values).map((side) => [side, newId()]));
  return { ...slot, values, ids, completedAt: at };
}

/** The working set saved last, the one a reserve is asked about. */
export const lastWorking = ({ exercise }: ExerciseState): StoredSet | null =>
  exercise.saved
    .filter(({ isWarmup }) => !isWarmup)
    .reduce<StoredSet | null>(
      (last, set) => (!last || set.completedAt >= last.completedAt ? set : last),
      null,
    );

/** The same reserve once more takes it back. */
export function withReserve(state: ExerciseState, reserve: Reserve) {
  const set = lastWorking(state);
  if (!set) return null;
  const rated = { ...set, reserve: set.reserve === reserve ? null : reserve };
  const saved = state.exercise.saved.map((one) => (one === set ? rated : one));
  return { state: withSaved(state, saved), set: rated };
}

export function afterSaving(state: ExerciseState, set: StoredSet): ExerciseState {
  const { progress, exercise } = state;
  const others = exercise.saved.filter((one) => !isSameSlot(set, one));
  const saved = withSaved(state, [...others, set]);
  if (progress.editing) return stopEditing(saved);
  const openWarmups = progress.openWarmups - (set.isWarmup ? 1 : 0);
  return patch(saved, { draft: null, openWarmups });
}

export function afterRemoving(state: ExerciseState, set: StoredSet): ExerciseState {
  const { extra, editing } = withoutSlot(gridOf(state), set);
  const others = state.exercise.saved.filter((one) => one !== set);
  const editDraft = editing ? state.progress.editDraft : null;
  return patch(withSaved(state, others), { extra, editing, editDraft });
}

/** Where a removed set may return to: its own place, unless something was saved there meanwhile. */
export function placeFor(state: ExerciseState, set: StoredSet): StoredSet {
  const { saved } = state.exercise;
  if (!saved.some((one) => isSameSlot(set, one))) return set;
  return { ...set, position: nextPosition(saved, set.isWarmup) };
}
