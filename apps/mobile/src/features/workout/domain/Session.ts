import type { Id } from '@/core/domain/Id';
import type { LocalDate } from '@/core/domain/LocalDate';
import type { Reps } from '@/core/domain/Reps';
import type { Weight } from '@/core/domain/Weight';

export type SessionId = Id<'Session'>;
export type SessionExerciseId = Id<'SessionExercise'>;
export type SetId = Id<'Set'>;
export type ExerciseId = Id<'Exercise'>;

export interface NewSession {
  readonly id: SessionId;
  readonly name: string;
  readonly date: LocalDate;
  readonly startedAt: Date;
}

export interface SessionExercise {
  readonly id: SessionExerciseId;
  readonly sessionId: SessionId;
  readonly exerciseId: ExerciseId;
  readonly position: number;
}

export interface SetEntry {
  readonly id: SetId;
  readonly sessionExerciseId: SessionExerciseId;
  readonly position: number;
  readonly side: 'both' | 'left' | 'right';
  readonly isWarmup: boolean;
  readonly weight: Weight | null;
  readonly addedWeight: Weight | null;
  /** What a band takes off. */
  readonly assistance?: Weight | null;
  readonly reps: Reps | null;
  readonly seconds?: number | null;
  readonly meters?: number | null;
  /** Tenths. */
  readonly rpe?: number | null;
  readonly completedAt: Date;
}

export interface SessionSummary extends NewSession {
  readonly status: 'active' | 'finished' | 'discarded';
  readonly volume: Weight;
  readonly sets: number;
}
