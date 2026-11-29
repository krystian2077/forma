import { bestOf, bySession, wholeLifts, type Lift, type Performance } from './lifts';

export interface RecordEvent extends Lift {
  readonly kind: 'weight' | 'reps';
}

/** One workout on the chart of an exercise. */
export interface Point extends Lift {
  readonly mostReps: number;
}

/** Everything a person reached in one exercise. */
export interface ExerciseRecords {
  readonly heaviest: Lift | null;
  /** The most repetitions with every weight, the heaviest weight first. */
  readonly most: readonly Lift[];
  readonly sides: { readonly left: Lift | null; readonly right: Lift | null };
  /** Every time something was beaten. The first workout beats nothing: it is where one starts. */
  readonly events: readonly RecordEvent[];
  readonly points: readonly Point[];
}

/** Of equal weights the earlier one, whatever the repetitions (docs/09 §2). */
function heaviestOf(lifts: readonly Lift[]): Lift | null {
  return lifts.reduce<Lift | null>(
    (best, lift) => (lift.grams > (best?.grams ?? 0) ? lift : best),
    null,
  );
}

function mostByWeight(lifts: readonly Lift[]): Map<number, Lift> {
  const most = new Map<number, Lift>();
  for (const lift of lifts) {
    const known = most.get(lift.grams);
    if (!known || lift.reps > known.reps) most.set(lift.grams, lift);
  }
  return most;
}

/** What one workout beat, compared with everything before it. */
function eventsOf(lifts: readonly Lift[], past: readonly Lift[]): RecordEvent[] {
  if (past.length === 0) return [];
  const heaviest = heaviestOf(lifts);
  const known = heaviestOf(past);
  const events: RecordEvent[] = [];
  if (heaviest && heaviest.grams > (known?.grams ?? 0)) {
    events.push({ ...heaviest, kind: 'weight' });
  }
  const before = mostByWeight(past);
  for (const lift of mostByWeight(lifts).values()) {
    const most = before.get(lift.grams);
    if (most && lift.reps > most.reps) events.push({ ...lift, kind: 'reps' });
  }
  return events;
}

function pointOf(lifts: readonly Lift[]): Point[] {
  const best = bestOf(lifts);
  return best ? [{ ...best, mostReps: Math.max(...lifts.map(({ reps }) => reps)) }] : [];
}

export function recordsOf(sets: readonly Performance[]): ExerciseRecords {
  const sessions = bySession(sets)
    .map(wholeLifts)
    .filter((lifts) => lifts.length > 0);
  const past: Lift[] = [];
  const events: RecordEvent[] = [];
  for (const lifts of sessions) {
    events.push(...eventsOf(lifts, past));
    past.push(...lifts);
  }
  const oneSide = (side: 'left' | 'right') =>
    heaviestOf(sets.flatMap((set) => (set[side] ? [set[side]] : [])));
  return {
    heaviest: heaviestOf(past),
    most: [...mostByWeight(past).values()].sort((a, b) => b.grams - a.grams),
    sides: { left: oneSide('left'), right: oneSide('right') },
    events,
    points: sessions.flatMap(pointOf),
  };
}
