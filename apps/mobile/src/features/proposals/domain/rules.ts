/** One workout of an exercise, as far as the rules are concerned. */
export interface Session {
  /** Days before today. */
  readonly daysAgo: number;
  readonly date: string;
  /** The best estimated repetition; zero when nothing can be said. */
  readonly max: number;
  readonly grams: number;
  readonly totalReps: number;
}

export interface Planned {
  readonly itemId: string;
  readonly exerciseId: string;
  readonly name: string;
  readonly dayName: string;
  readonly sets: number;
  readonly part: string | null;
  readonly isDumbbell: boolean;
  /** The oldest first. */
  readonly sessions: readonly Session[];
  /** "3 × 12 in every set" the last time; null when it was not. */
  readonly ready: { readonly sets: number; readonly reps: number } | null;
  /** What could be done instead, and is not in the plan. */
  readonly substitute: { readonly id: string; readonly name: string } | null;
}

export interface Facts {
  readonly items: readonly Planned[];
  readonly planId: string;
  readonly planDays: number;
  /** Sets a week of every part of the body. */
  readonly load: readonly { readonly part: string; readonly sets: number }[];
  /** "Only today", more than once. */
  readonly swaps: readonly {
    readonly from: string;
    /** The place in the plan where it happened most often. */
    readonly itemId: string | null;
    readonly to: { readonly id: string; readonly name: string };
    readonly times: number;
  }[];
}

interface Base {
  /** The same proposal has the same key every time it is worked out. */
  readonly key: string;
  readonly itemId: string;
  readonly exerciseId: string;
  readonly name: string;
}

export type Proposal =
  | (Base & {
      readonly kind: 'progression';
      readonly grams: number;
      readonly sets: number;
      readonly reps: number;
    })
  | (Base & {
      readonly kind: 'plateau' | 'swap';
      readonly to: { readonly id: string; readonly name: string };
    })
  | (Base & {
      readonly kind: 'review';
      readonly part: string;
      readonly partSets: number;
      readonly dayName: string;
      readonly add: number;
    });

const STEP_G = 2_500;
const DUMBBELL_STEP_G = 2_000;
const LIGHT_DUMBBELL_STEP_G = 1_000;
const LIGHT_G = 10_000;

/** What comes after this weight (docs/09 §4). */
export function nextGrams(grams: number, isDumbbell: boolean): number {
  if (!isDumbbell) return grams + STEP_G;
  return grams + (grams < LIGHT_G ? LIGHT_DUMBBELL_STEP_G : DUMBBELL_STEP_G);
}

function progression({ ready, sessions, ...item }: Planned): Proposal[] {
  const last = sessions.at(-1);
  if (!ready || !last || last.grams === 0) return [];
  const { itemId, exerciseId, name } = item;
  return [
    {
      kind: 'progression',
      key: `progression:${exerciseId}:${last.date}`,
      itemId,
      exerciseId,
      name,
      grams: nextGrams(last.grams, item.isDumbbell),
      ...ready,
    },
  ];
}

const STILL_DAYS = 21;
const FEWEST_SESSIONS = 3;

const isBetter = (one: Session, than: Session): boolean =>
  one.max > than.max || (one.grams === than.grams && one.totalReps > than.totalReps);

/**
 * Where the standing still began: the last time something got better. It stays the same from week
 * to week, so an answer given once counts until there is something new.
 */
function startOf(sessions: readonly Session[], from: Session): Session {
  let start = from;
  for (const earlier of [...sessions].slice(0, sessions.indexOf(from)).reverse()) {
    if (isBetter(start, earlier)) break;
    start = earlier;
  }
  return start;
}

/** Null while the exercise goes on; otherwise the workout it has not got past. */
export function stuckAt(sessions: readonly Session[]): Session | null {
  const recent = sessions.filter(({ daysAgo }) => daysAgo < STILL_DAYS);
  const before = sessions.filter(({ daysAgo }) => daysAgo >= STILL_DAYS).at(-1);
  if (!before || recent.length < FEWEST_SESSIONS) return null;
  return recent.some((one) => isBetter(one, before)) ? null : startOf(sessions, before);
}

function plateau({ sessions, ready, substitute, ...item }: Planned): Proposal[] {
  const stuck = ready || !substitute ? null : stuckAt(sessions);
  if (!stuck || !substitute) return [];
  const { itemId, exerciseId, name } = item;
  const key = `plateau:${exerciseId}:${stuck.date}`;
  return [{ kind: 'plateau', key, itemId, exerciseId, name, to: substitute }];
}

const TIMES = 3;

function swap(
  { from, itemId, to, times }: Facts['swaps'][number],
  items: readonly Planned[],
): Proposal[] {
  const places = items.filter(({ exerciseId }) => exerciseId === from);
  const item = places.find((one) => one.itemId === itemId) ?? places[0];
  if (!item || times < TIMES || items.some(({ exerciseId }) => exerciseId === to.id)) return [];
  const key = `swap:${from}:${to.id}`;
  return [{ kind: 'swap', key, itemId: item.itemId, exerciseId: from, name: item.name, to }];
}

const BLOCK_DAYS = 42;
const ENOUGH_SETS = 10;
const ADDED = 2;
const MOST_SETS = 5;

/** Every six weeks: the part that gets the least, and where to give it more. */
function review({ items, planId, planDays, load }: Facts): Proposal[] {
  const block = Math.floor(planDays / BLOCK_DAYS);
  if (block === 0) return [];
  const weak = load
    .filter(({ sets }) => sets > 0 && sets < ENOUGH_SETS)
    .sort((a, b) => a.sets - b.sets);
  for (const { part, sets } of weak) {
    const item = items.find((one) => one.part === part && one.sets + ADDED <= MOST_SETS);
    if (!item) continue;
    const { itemId, exerciseId, name, dayName } = item;
    const key = `review:${planId}:${block}`;
    const base = { key, itemId, exerciseId, name };
    return [{ ...base, kind: 'review', part, partSets: sets, dayName, add: ADDED }];
  }
  return [];
}

/** An exercise done on two days of the plan is one exercise. */
const firstOfEach = (items: readonly Planned[]): readonly Planned[] =>
  items.filter(
    (item, index) => items.findIndex(({ exerciseId }) => exerciseId === item.exerciseId) === index,
  );

/** Everything worth proposing today, the good news first. */
export function proposalsFrom(facts: Facts): readonly Proposal[] {
  const items = firstOfEach(facts.items);
  return [
    ...items.flatMap(progression),
    ...facts.swaps.flatMap((one) => swap(one, facts.items)),
    ...items.flatMap(plateau),
    ...review(facts),
  ];
}
