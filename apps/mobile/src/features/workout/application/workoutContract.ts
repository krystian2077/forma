import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';

import type { SessionId } from '../domain/Session';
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
  /** The workout is stored as finished. */
  readonly onFinished?: (id: SessionId) => void;
}

/** A set was done; what reacts to it (the rest timer) does not have to watch every change. */
export interface SavedEvent {
  readonly isWarmup: boolean;
  readonly isExerciseDone: boolean;
  readonly rest: number | null;
}

/** What was removed last. */
export interface Undo {
  readonly index: number;
  readonly set: StoredSet;
  readonly extra: number;
}
