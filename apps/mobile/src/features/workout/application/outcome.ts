import { isDone, type ExerciseState } from './exerciseState';
import { roundAfter } from './superset';
import type { StoredSet } from './workout';
import type { PrimaryResult, SavedEvent } from './workoutContract';
import type { Running } from './running';

interface Outcome {
  readonly event: SavedEvent;
  readonly result: PrimaryResult;
}

/** What others hear about a set that was just saved. */
export function outcomeOf(
  running: Running | null,
  state: ExerciseState,
  { isWarmup }: StoredSet,
): Outcome {
  const isExerciseDone = isDone(state);
  const { turn, isRoundOpen } = roundAfter(running, isWarmup);
  return {
    event: {
      isWarmup,
      isExerciseDone,
      rest: state.exercise.rest,
      isCompound: state.exercise.isCompound,
      isRoundOpen,
    },
    result: { kind: 'saved', isExerciseDone, turn },
  };
}
