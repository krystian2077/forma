import type { CorrectedExercise, Correction, FinishedSet } from '../domain/correction';
import type { SetId } from '../domain/Session';

export interface FinishedExercise {
  readonly exercise: CorrectedExercise;
  readonly sets: readonly FinishedSet[];
}

export interface CorrectionRepository {
  /** Only a finished workout. */
  load(id: string): Correction | null;
  /** Null for an exercise nobody knows. */
  describe(exerciseId: string): Pick<CorrectedExercise, 'name' | 'shape'> | null;
  /** Everything or nothing. `known` are the sets there were before. */
  save(
    correction: Correction,
    exercises: readonly FinishedExercise[],
    known: readonly SetId[],
  ): void;
  remove(id: string): void;
}
