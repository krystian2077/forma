import type { LocalDate } from '@/core/domain/LocalDate';

import type { Badge, BadgeKind } from '../domain/badges';
import type { Target } from '../domain/comparison';
import type { LiftedSet } from '../domain/lifts';
import type { ExerciseRecords } from '../domain/records';

export interface PastExercise {
  readonly exerciseId: string;
  readonly name: string;
  /** Null when there is no plan to reach. */
  readonly target: Target | null;
  readonly sets: readonly LiftedSet[];
}

/** A finished workout. */
export interface PastWorkout {
  readonly id: string;
  readonly planDayId: string | null;
  readonly name: string;
  readonly date: LocalDate;
  readonly startedAt: number;
  readonly endedAt: number;
  readonly seconds: number;
  readonly grams: number;
  readonly sets: number;
}

export interface EarnedBadge {
  readonly kind: BadgeKind;
  readonly level: number | null;
  readonly sessionId: string | null;
  readonly earnedAt: number;
}

export interface HistoryRepository {
  atomically(work: () => void): void;
  /** Of finished workouts, for every exercise that has a set. */
  fingerprints(): ReadonlyMap<string, string>;
  knownFingerprints(): ReadonlyMap<string, string>;
  setsOf(exerciseId: string): readonly LiftedSet[];
  records(exerciseId: string): ExerciseRecords | null;
  keepRecords(exerciseId: string, fingerprint: string, records: ExerciseRecords): void;
  dropRecords(exerciseId: string): void;

  workout(id: string): PastWorkout | null;
  /** The latest first. */
  workouts(): readonly PastWorkout[];
  /** What the person wrote about a workout; empty when nothing. */
  noteOf(sessionId: string): string;
  keepNote(sessionId: string, note: string): void;
  exercisesOf(sessionId: string): readonly PastExercise[];
  nameOf(exerciseId: string): string;
  /** Done in the most workouts; of equally frequent ones the latest. */
  favoriteExercise(): string | null;

  badges(): readonly EarnedBadge[];
  hasBadge(key: string): boolean;
  keepBadge(badge: Badge, from: PastWorkout): void;
}
