import { MUSCLES, type Muscle } from '@/core/domain/Muscle';

const HOUR = 3_600_000;
const REST_H = 48;
const LONG_REST_H = 72;
const MANY_SETS = 12;
const LEGS: readonly Muscle[] = ['quads', 'hamstrings', 'adductors', 'calves', 'glutes'];

/** Before this nothing counts any more. */
export const LONGEST_REST_MS = LONG_REST_H * HOUR;

/** One exercise of a workout. */
export interface Effort {
  readonly endedAt: number;
  /** Trained directly; the helping ones rest. */
  readonly muscles: readonly Muscle[];
  readonly sets: number;
}

export interface Readiness {
  readonly ready: readonly Muscle[];
  readonly resting: readonly Muscle[];
}

/** Two days of rest, and three for legs after a long workout (docs/09 §7). */
export function readinessOf(efforts: readonly Effort[], now: number): Readiness {
  const legSets = new Map<number, number>();
  for (const { endedAt, muscles, sets } of efforts) {
    if (!muscles.some((muscle) => LEGS.includes(muscle))) continue;
    legSets.set(endedAt, (legSets.get(endedAt) ?? 0) + sets);
  }
  const restOf = (muscle: Muscle, endedAt: number): number =>
    LEGS.includes(muscle) && (legSets.get(endedAt) ?? 0) > MANY_SETS ? LONG_REST_H : REST_H;
  const isResting = (muscle: Muscle): boolean =>
    efforts.some(
      ({ muscles, endedAt, sets }) =>
        sets > 0 && muscles.includes(muscle) && now - endedAt < restOf(muscle, endedAt) * HOUR,
    );
  return {
    ready: MUSCLES.filter((muscle) => !isResting(muscle)),
    resting: MUSCLES.filter(isResting),
  };
}
