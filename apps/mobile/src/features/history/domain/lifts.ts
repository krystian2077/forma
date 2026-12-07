/** One stored set of a finished workout: for an exercise done one side at a time, one side of it. */
export interface LiftedSet {
  readonly id: string;
  readonly sessionId: string;
  readonly startedAt: number;
  /** The day of the workout, as the person saw it. */
  readonly date: string;
  /** Both sides of one set share it. */
  readonly place: string;
  readonly position: number;
  readonly side: 'both' | 'left' | 'right';
  readonly isWarmup: boolean;
  /** Null when the exercise has no weight. */
  readonly grams: number | null;
  readonly reps: number;
  /** What the kilograms are, when they are not the weight itself. */
  readonly load?: 'added' | 'band';
  /** With added weight: the body weight of that day, when the person weighed in before it. */
  readonly body?: number;
  /** The place in the plan it was done at; null outside of the plan. */
  readonly itemId?: string | null;
  readonly seconds?: number | null;
  readonly meters?: number | null;
  /** Tenths; null without an answer. */
  readonly rpe?: number | null;
}

/** What was lifted in one working set. */
export interface Lift {
  readonly setId: string;
  readonly sessionId: string;
  readonly date: string;
  readonly grams: number;
  readonly reps: number;
  /** Lifted besides the grams: the body under added weight. Strength is both together. */
  readonly body?: number;
}

/** A whole working set. */
export interface Performance {
  readonly sessionId: string;
  /** What the set is worth: for two sides the weaker one, null while a side is missing. */
  readonly whole: Lift | null;
  readonly left: Lift | null;
  readonly right: Lift | null;
  /** Of all sides together. */
  readonly totalReps: number;
}

const toLift = ({ id, sessionId, date, grams, reps, body }: LiftedSet): Lift => ({
  setId: id,
  sessionId,
  date,
  grams: grams ?? 0,
  reps,
  ...(body !== undefined ? { body } : {}),
});

/** Kilograms first, then repetitions. */
export const isBetter = (one: Lift, other: Lift): boolean =>
  one.grams === other.grams ? one.reps > other.reps : one.grams > other.grams;

/** Of equal lifts the earlier one. */
export function bestOf(lifts: readonly Lift[]): Lift | null {
  return lifts.reduce<Lift | null>(
    (best, lift) => (best && !isBetter(lift, best) ? best : lift),
    null,
  );
}

function wholeOf(sides: readonly LiftedSet[]): Lift | null {
  const find = (side: LiftedSet['side']) => sides.find((one) => one.side === side);
  const both = find('both');
  if (both) return toLift(both);
  const [left, right] = [find('left'), find('right')];
  if (!left || !right) return null;
  const [one, other] = [toLift(left), toLift(right)];
  return isBetter(one, other) ? other : one;
}

/** Working sets with at least one repetition; those measured by time have none. The sets come in the order they were done. */
export function performances(sets: readonly LiftedSet[]): readonly Performance[] {
  // A band takes off: more kilograms of it are an easier set, so it is not compared with others.
  const working = sets.filter(
    ({ isWarmup, reps, load }) => !isWarmup && reps > 0 && load !== 'band',
  );
  const places = new Map<string, LiftedSet[]>();
  for (const set of working) {
    let place = set.place;
    // Saved by two devices in the same place: two sets, not one.
    while (places.get(place)?.some(({ side }) => side === set.side)) place += '+';
    const sides = places.get(place);
    if (sides) sides.push(set);
    else places.set(place, [set]);
  }
  return [...places.values()].map((sides) => {
    const sideOf = (side: LiftedSet['side']) => {
      const found = sides.find((one) => one.side === side);
      return found ? toLift(found) : null;
    };
    return {
      sessionId: sides[0]?.sessionId ?? '',
      whole: wholeOf(sides),
      left: sideOf('left'),
      right: sideOf('right'),
      totalReps: sides.reduce((sum, { reps }) => sum + reps, 0),
    };
  });
}

export const wholeLifts = (sets: readonly Performance[]): Lift[] =>
  sets.flatMap(({ whole }) => (whole ? [whole] : []));

/** One group for a workout, in the order of time. */
export function bySession(sets: readonly Performance[]): readonly (readonly Performance[])[] {
  const groups = new Map<string, Performance[]>();
  for (const set of sets) {
    const group = groups.get(set.sessionId);
    if (group) group.push(set);
    else groups.set(set.sessionId, [set]);
  }
  return [...groups.values()];
}
