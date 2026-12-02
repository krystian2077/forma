import { bestOf, wholeLifts, type Performance } from './lifts';

export type Comparison =
  | { readonly kind: 'weight' | 'reps' | 'total'; readonly difference: number }
  | { readonly kind: 'same' };

const WEEK = 7;
const MIN_WEEKS = 4;

const totalReps = (sets: readonly Performance[]): number =>
  sets.reduce((sum, set) => sum + set.totalReps, 0);

/** The best set of today against the best set of then (docs/09 §3). Grams or repetitions. */
export function compare(
  today: readonly Performance[],
  before: readonly Performance[],
): Comparison | null {
  const now = bestOf(wholeLifts(today));
  const then = bestOf(wholeLifts(before));
  if (!now || !then) return null;
  const weight = now.grams - then.grams;
  if (weight !== 0) return { kind: 'weight', difference: weight };
  const reps = now.reps - then.reps;
  if (reps !== 0) return { kind: 'reps', difference: reps };
  const total = totalReps(today) - totalReps(before);
  // Fewer repetitions in fewer sets say only that the workout was shorter.
  const isShorter = today.length < before.length && total < 0;
  return total === 0 || isShorter ? { kind: 'same' } : { kind: 'total', difference: total };
}

export interface Target {
  readonly sets: number;
  readonly mostReps: number;
}

/** "3 × 12 in every set": time for more weight (docs/09 §4). */
export function isReadyForMore(done: readonly Performance[], target: Target): boolean {
  if (target.sets === 0 || done.length < target.sets) return false;
  const grams = done[0]?.whole?.grams ?? 0;
  if (grams === 0) return false;
  return done.every(({ whole, left, right }) =>
    // A null side does not exist; a null whole is half a set.
    [whole, left ?? whole, right ?? whole].every(
      (lift) => lift?.grams === grams && lift.reps >= target.mostReps,
    ),
  );
}

interface Least {
  readonly sets: number;
  readonly leastReps: number;
}

/** All the sets were done with one weight, and not one reached the range (docs/22 §3). */
function isBelow(done: readonly Performance[], target: Least): boolean {
  if (target.sets === 0 || done.length < target.sets) return false;
  const grams = done[0]?.whole?.grams ?? 0;
  return (
    grams > 0 && done.every(({ whole }) => whole?.grams === grams && whole.reps < target.leastReps)
  );
}

/** The last two times: one weight, and too heavy both times. */
export function isTwiceBelow(
  sessions: readonly (readonly Performance[])[],
  target: Least,
): boolean {
  const [before = [], last = []] = sessions.slice(-2);
  const isSame = before[0]?.whole?.grams === last[0]?.whole?.grams;
  return isSame && isBelow(before, target) && isBelow(last, target);
}

export interface PastVolume {
  readonly daysAgo: number;
  readonly grams: number;
}

/**
 * How many weeks ago the same training was last at least as strong, or how long it has been done.
 * Null below four weeks: nothing worth saying.
 */
export function weeksSinceStronger(grams: number, past: readonly PastVolume[]): number | null {
  const stronger = past.filter((one) => one.grams >= grams).map(({ daysAgo }) => daysAgo);
  const days =
    stronger.length > 0 ? Math.min(...stronger) : Math.max(0, ...past.map((one) => one.daysAgo));
  const weeks = Math.floor(days / WEEK);
  return grams > 0 && weeks >= MIN_WEEKS ? weeks : null;
}
