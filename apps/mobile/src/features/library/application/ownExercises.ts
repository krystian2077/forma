import type { Muscle } from '@/core/domain/Muscle';

import type { Exercise } from '../domain/Exercise';

export interface OwnExercise {
  readonly name: string;
  readonly equipment: string;
  readonly main: readonly Muscle[];
  readonly helping: readonly Muscle[];
  readonly isUnilateral: boolean;
  readonly setType: Exercise['setType'];
}

export interface OwnExercises {
  /** The id of what was made. */
  add(exercise: OwnExercise): string;
  /** Plans and history keep pointing at it; only the library forgets it. */
  remove(id: string): void;
}
