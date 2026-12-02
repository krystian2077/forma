import type { LocalDate } from '@/core/domain/LocalDate';
import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';

import type { SessionId } from '../domain/Session';
import type { StoredSet, WorkoutRepository } from './workout';

export type PrimaryResult =
  | { readonly kind: 'none' | 'moved' | 'updated' }
  | {
      readonly kind: 'saved';
      readonly isExerciseDone: boolean;
      /** Whose turn it is in the superset. */
      readonly turn: number | null;
    };

export interface WorkoutDependencies {
  readonly repository: WorkoutRepository;
  readonly clock: Clock;
  readonly ids: IdGenerator;
  /** Runs later, after the frame that answers the touch. */
  readonly defer: (work: () => void) => void;
  /** Supersets are a module; a workout begun without it has none. */
  readonly hasSupersets?: () => boolean;
  /** Percent: after a break the last weights are offered lighter. */
  readonly lighterBy?: (lastDay: LocalDate | null) => number;
  /** The default rest of the person, in seconds; -1: the exercise decides. */
  readonly restSetting?: () => number;
  /** The workout is stored as finished. */
  readonly onFinished?: (id: SessionId) => void;
}

/** A set was done; what reacts to it (the rest timer) does not have to watch every change. */
export interface SavedEvent {
  readonly isWarmup: boolean;
  readonly isExerciseDone: boolean;
  readonly rest: number | null;
  readonly isCompound: boolean;
  /** In the middle of a round nobody rests. */
  readonly isRoundOpen: boolean;
}

/** What was removed last. */
export interface Undo {
  readonly index: number;
  readonly set: StoredSet;
  readonly extra: number;
}
