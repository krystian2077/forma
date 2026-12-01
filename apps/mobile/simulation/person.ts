/** A small generator of its own: the same seed is the same person with the same luck. */
export function luck(seed: number) {
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  const normal = (): number =>
    Math.sqrt(-2 * Math.log(next() || 1e-9)) * Math.cos(2 * Math.PI * next());
  const chance = (p: number): boolean => next() < p;
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)] as T;
  return { next, normal, chance, pick };
}

export type Luck = ReturnType<typeof luck>;

export const TRAITS = {
  /** Gain of strength a week, in percent. */
  gain: [1, 0.5, 0.25, 0, -0.2],
  /** Of planned workouts, how many happen. */
  adherence: [1, 0.85, 0.6, 0.3],
  strength: ['weak', 'average', 'strong'],
  days: [2, 3, 4, 5, 6],
  minutes: [45, 60, 90],
  goal: ['strength', 'physique', 'fitness'],
  wanted: ['', 'glutes', 'back', 'glutes,legs', 'chest,shoulders'],
  gear: ['all', 'machines', 'dumbbells', 'bands', 'none'],
  limits: ['', 'knees', 'back', 'shoulders', 'knees,back,shoulders'],
  /** What becomes of proposals. */
  answer: ['accept', 'dismiss', 'ignore', 'random', 'acceptAndUndo'],
  /** Breaks of that many days, once in the middle. */
  away: [0, 10, 16, 30, 70],
  /** How tidy somebody is with the phone. */
  habit: ['tidy', 'corrects', 'kills', 'skips', 'chaos'],
  plan: ['generated', 'program', 'free', 'changes'],
  hour: [6, 13, 18, 23],
  modules: ['simple', 'gym', 'everything'],
} as const;

export type Traits = { readonly [K in keyof typeof TRAITS]: (typeof TRAITS)[K][number] };

const NAMES = Object.keys(TRAITS) as (keyof Traits)[];
const keyOf = (a: number, va: number, b: number, vb: number) => `${a}:${va}|${b}:${vb}`;

/**
 * People in whom every pair of values of every two traits meets at least once. All combinations
 * would be a few billion; most faults need no more than two things at the same time.
 */
export function everyPair(seed: number): readonly Traits[] {
  const { next } = luck(seed);
  const open = new Set<string>();
  const sizes = NAMES.map((name) => TRAITS[name].length);
  for (let a = 0; a < NAMES.length; a += 1)
    for (let b = a + 1; b < NAMES.length; b += 1)
      for (let va = 0; va < (sizes[a] ?? 0); va += 1)
        for (let vb = 0; vb < (sizes[b] ?? 0); vb += 1) open.add(keyOf(a, va, b, vb));
  const people: number[][] = [];
  const won = (row: number[]) => {
    const list: string[] = [];
    for (let a = 0; a < row.length; a += 1)
      for (let b = a + 1; b < row.length; b += 1) {
        const key = keyOf(a, row[a] ?? 0, b, row[b] ?? 0);
        if (open.has(key)) list.push(key);
      }
    return list;
  };
  while (open.size > 0) {
    const tries = Array.from({ length: 40 }, () => sizes.map((size) => Math.floor(next() * size)));
    // One open pair is put in by hand, so that every round closes something.
    const [first = ''] = open;
    const [left = '', right = ''] = first.split('|');
    tries.forEach((row) =>
      [left, right].forEach((part) => {
        const [at = '0', value = '0'] = part.split(':');
        row[Number(at)] = Number(value);
      }),
    );
    const best = tries.sort((x, y) => won(y).length - won(x).length)[0] ?? [];
    won(best).forEach((key) => open.delete(key));
    people.push(best);
  }
  return people.map(toTraits);
}

const toTraits = (row: readonly number[]): Traits =>
  Object.fromEntries(
    NAMES.map((name, at) => [name, TRAITS[name][row[at] ?? 0]]),
  ) as unknown as Traits;

export function anybody(seed: number): Traits {
  const { next } = luck(seed);
  return toTraits(NAMES.map((name) => Math.floor(next() * TRAITS[name].length)));
}
