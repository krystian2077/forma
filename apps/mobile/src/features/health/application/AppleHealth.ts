import type { DailyWeight, HealthWeight } from '../domain/dailyWeights';

export interface FinishedWorkout {
  readonly start: Date;
  readonly end: Date;
}

/** Apple Health on this phone. Nothing read from it ever leaves the phone (rule 7). */
export interface AppleHealth {
  isAvailable(): boolean;
  /** iOS shows its sheet only the first time; later calls answer at once. */
  allow(): Promise<boolean>;
  weightsSince(since: Date): Promise<readonly HealthWeight[]>;
  saveWorkout(workout: FinishedWorkout): Promise<void>;
}

/** The copy of the weights of Apple Health kept on this phone, never in the outbox. */
export interface HealthWeights {
  /** Replaces every day from `since` on: a weighing deleted in Health goes away here too. */
  replace(since: string, days: readonly DailyWeight[]): void;
}
