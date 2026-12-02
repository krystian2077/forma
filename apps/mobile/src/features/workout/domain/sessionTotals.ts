import { Weight } from '@/core/domain/Weight';

import type { SetEntry } from './Session';

export interface SessionTotals {
  readonly volume: Weight;
  readonly sets: number;
}

/** Band assistance and body weight alone lift no kilograms that count (docs/07). */
function volumeOf({ weight, addedWeight, reps }: SetEntry): Weight {
  const lifted = addedWeight ?? weight;
  return lifted && reps ? lifted.times(reps.count) : Weight.zero;
}

/** Left and right share a position, so together they are one set with the volume of both. */
export function sessionTotals(entries: readonly SetEntry[]): SessionTotals {
  const working = entries.filter((entry) => !entry.isWarmup);
  // Sides of one set share a place; two phones that saved the same place made two sets (R-132).
  const places = working.map(({ sessionExerciseId, position, side, id }) =>
    side === 'both' ? `${sessionExerciseId}:${position}:${id}` : `${sessionExerciseId}:${position}`,
  );
  return {
    volume: working.reduce((sum, entry) => sum.plus(volumeOf(entry)), Weight.zero),
    sets: new Set(places).size,
  };
}
