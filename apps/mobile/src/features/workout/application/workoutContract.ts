import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';

import type { StoredSet, WorkoutRepository } from './workout';

export type PrimaryResult =
  | { readonly kind: 'none' | 'moved' | 'updated' }
  | { readonly kind: 'saved'; readonly isExerciseDone: boolean };

export interface WorkoutDependencies {
  readonly repository: WorkoutRepository;
  readonly clock: Clock;
  readonly ids: IdGenerator;
  /** Runs later, after the frame that answers the touch. */
  readonly defer: (work: () => void) => void;
}

/** What was removed last. */
export interface Undo {
  readonly index: number;
  readonly set: StoredSet;
  readonly extra: number;
}
