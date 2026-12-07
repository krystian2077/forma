import { bySession, performances, wholeLifts, type LiftedSet } from './lifts';

export type Formula = 'epley' | 'brzycki';

/** Above this the formulas say too little. */
const MOST_REPS = 12;
const ROUND_TO_G = 500;

interface Lifted {
  readonly grams: number;
  readonly reps: number;
  /** The body under added weight (docs/02, working decision of 7.12.2026). */
  readonly body?: number;
}

/**
 * One repetition with as much as possible, estimated from a set; null when it says nothing. With
 * added weight and a known body weight it is of both together: +10 kg on a belt is not 10 kg.
 */
export function estimatedMax(lifted: Lifted, formula: Formula): number | null {
  const { reps } = lifted;
  const grams = lifted.grams + (lifted.body ?? 0);
  if (grams <= 0 || reps < 1 || reps > MOST_REPS) return null;
  const max = formula === 'epley' ? grams * (1 + reps / 30) : (grams * 36) / (37 - reps);
  return Math.round((reps === 1 ? grams : max) / ROUND_TO_G) * ROUND_TO_G;
}

/** The best one of many sets. */
export function bestMax(lifts: readonly Lifted[], formula: Formula): number | null {
  const all = lifts.flatMap((lift) => estimatedMax(lift, formula) ?? []);
  return all.length > 0 ? Math.max(...all) : null;
}

/** The best one of every workout, the oldest first. */
export const maxes = (sets: readonly LiftedSet[], formula: Formula): readonly number[] =>
  bySession(performances(sets)).flatMap((session) => bestMax(wholeLifts(session), formula) ?? []);
