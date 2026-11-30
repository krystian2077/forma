import type { ExerciseState } from './exerciseState';
import type { Workout } from './workout';

/** A workout that is going on. */
export interface Running {
  readonly workout: Workout;
  readonly index: number;
  readonly states: readonly ExerciseState[];
}
