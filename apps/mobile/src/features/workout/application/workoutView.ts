import type { ExerciseId } from '../domain/Session';
import { nextStep, type SetDraft, type SetValues, type Step } from '../domain/setDraft';
import { quickRepeat, rowsOf, type QuickRepeat, type Row } from '../domain/setGrid';
import { draftIn, gridOf, isDone, shapeIn, type ExerciseState } from './exerciseState';
import type { Running } from './running';
import { supersetOf, type SupersetView } from './superset';
import type { Progress, WorkoutExercise } from './workout';

export interface WorkoutView {
  readonly id: string;
  readonly name: string;
  readonly startedAt: Date;
  readonly index: number;
  readonly count: number;
  readonly exercise: WorkoutExercise;
  readonly progress: readonly ('done' | 'current' | 'open')[];
  readonly rows: readonly Row[];
  readonly draft: SetDraft | null;
  readonly isEditing: boolean;
  /** When the set being timed began, in milliseconds. */
  readonly timing: number | null;
  readonly step: Step;
  readonly repeat: QuickRepeat | null;
  readonly nextName: string | null;
  readonly superset: SupersetView | null;
  readonly canUndo: boolean;
  /** Without a single set the workout would leave no trace. */
  readonly isEmpty: boolean;
  /** The last set, or the start. Milliseconds. */
  readonly lastActivityAt: number;
}

const SHAPED = new WeakMap<WorkoutExercise, WorkoutExercise>();
const WAIT: Step = { kind: 'wait' };

export const withState = (running: Running, state: ExerciseState): Running => ({
  ...running,
  states: running.states.map((one) => (one.exercise.id === state.exercise.id ? state : one)),
});

export const progressOf = ({ states, index }: Running): Progress => ({
  current: index,
  exercises: Object.fromEntries(states.map(({ exercise, progress }) => [exercise.id, progress])),
});

export function nextIndex({ states, index }: Running): number | null {
  const found = states.findIndex((state, place) => place > index && !isDone(state));
  return found === -1 ? null : found;
}

interface ViewContext {
  readonly canUndo: boolean;
  readonly last: (exercise: ExerciseId) => SetValues | null;
  readonly before: WorkoutView | null;
}

/** A row that did not change stays the same object, so the screen does not draw it again. */
function sameRows(rows: readonly Row[], before: WorkoutView | null): readonly Row[] {
  const known = new Map((before?.rows ?? []).map((row) => [JSON.stringify(row), row]));
  return rows.map((row) => known.get(JSON.stringify(row)) ?? row);
}

const progressBar = ({ states, index }: Running): WorkoutView['progress'] =>
  states.map((state, place) => {
    if (place === index) return 'current';
    return isDone(state) ? 'done' : 'open';
  });

function nextNameOf(running: Running): string | null {
  const next = nextIndex(running);
  return next === null ? null : (running.states[next]?.exercise.name ?? null);
}

const lastActivity = ({ workout, states }: Running): number =>
  states
    .flatMap(({ exercise }) => exercise.saved)
    .reduce(
      (last, { completedAt }) => Math.max(last, completedAt.getTime()),
      workout.startedAt.getTime(),
    );

/** With the shape its next set has. The same object when nothing changed. */
function withShape(state: ExerciseState): WorkoutExercise {
  const { exercise } = state;
  const shape = shapeIn(state);
  if (shape === exercise.shape) return exercise;
  const known = SHAPED.get(exercise);
  if (known?.shape === shape) return known;
  const shaped = { ...exercise, shape };
  SHAPED.set(exercise, shaped);
  return shaped;
}

/** Digits do not change it, so the strip above the sets is not drawn again. */
function sameSuperset(next: SupersetView | null, before: WorkoutView | null): SupersetView | null {
  const known = before?.superset ?? null;
  return JSON.stringify(known) === JSON.stringify(next) ? known : next;
}

export function createView(running: Running, context: ViewContext): WorkoutView | null {
  const { workout, index, states } = running;
  const state = states[index];
  if (!state) return null;
  const { progress } = state;
  const exercise = withShape(state);
  const draft = draftIn(state);
  const grid = exercise.shape && gridOf(state);
  return {
    id: workout.id,
    name: workout.name,
    startedAt: workout.startedAt,
    index,
    count: states.length,
    exercise,
    progress: progressBar(running),
    rows: grid ? sameRows(rowsOf(grid), context.before) : [],
    draft,
    isEditing: progress.editing !== null,
    timing: progress.timing ?? null,
    step: draft ? nextStep(draft) : WAIT,
    repeat: grid && quickRepeat(grid, context.last(exercise.exerciseId)),
    nextName: nextNameOf(running),
    superset: sameSuperset(supersetOf(running), context.before),
    canUndo: context.canUndo,
    isEmpty: states.every((one) => one.exercise.saved.length === 0),
    lastActivityAt: lastActivity(running),
  };
}
