import { history, liftedSet as set } from './testing/liftedSets';
import { compare, isReadyForMore, isTwiceBelow, weeksSinceStronger } from './comparison';
import { performances } from './lifts';

const lifts = (...sets: ReturnType<typeof set>[]) => performances(history(sets));
const sides = (kg: number, left: number, right: number) => [
  set(kg, left, { side: 'left' as const }),
  set(kg, right, { side: 'right' as const, samePosition: true }),
];

describe('compared with the previous time', () => {
  it.each([
    ['more kilograms', [set(45, 12)], [set(47.5, 8)], { kind: 'weight', difference: 2500 }],
    ['fewer kilograms', [set(45, 8)], [set(40, 12)], { kind: 'weight', difference: -5000 }],
    ['more repetitions', [set(45, 8)], [set(45, 10)], { kind: 'reps', difference: 2 }],
    ['fewer repetitions', [set(45, 8)], [set(45, 7)], { kind: 'reps', difference: -1 }],
    ['the same', [set(45, 8)], [set(45, 8)], { kind: 'same' }],
  ])('%s', (...[, before, today, expected]) => {
    expect(compare(lifts(...today), lifts(...before))).toEqual(expected);
  });

  it('kilograms go before repetitions', () => {
    const before = lifts(set(45, 8), set(40, 20));
    expect(compare(lifts(set(45, 9), set(40, 5)), before)).toEqual({ kind: 'reps', difference: 1 });
  });

  it('an equal best set leaves it to all the repetitions', () => {
    const before = lifts(set(45, 12), set(45, 8));
    expect(compare(lifts(set(45, 12), set(45, 11)), before)).toEqual({
      kind: 'total',
      difference: 3,
    });
  });

  it('a shorter workout is not a weaker one', () => {
    const before = lifts(set(45, 12), set(45, 11), set(45, 10));
    expect(compare(lifts(set(45, 12)), before)).toEqual({ kind: 'same' });
    expect(compare(lifts(set(45, 12), set(45, 11), set(45, 9)), before)).toEqual({
      kind: 'total',
      difference: -1,
    });
  });

  it('more repetitions in fewer sets are still more', () => {
    expect(
      compare(lifts(set(45, 12), set(45, 12)), lifts(set(45, 12), set(45, 5), set(45, 5))),
    ).toEqual({ kind: 'total', difference: 2 });
  });

  it('warm-ups do not count', () => {
    const today = lifts(set(60, 5, { isWarmup: true }), set(45, 8));
    expect(compare(today, lifts(set(45, 8)))).toEqual({ kind: 'same' });
  });

  it('the weaker side counts, and the total of both', () => {
    expect(compare(lifts(...sides(20, 12, 10)), lifts(...sides(20, 10, 8)))).toEqual({
      kind: 'reps',
      difference: 2,
    });
    expect(compare(lifts(...sides(20, 12, 8)), lifts(...sides(20, 10, 8)))).toEqual({
      kind: 'total',
      difference: 2,
    });
  });

  it('without a working set on either day there is nothing to compare', () => {
    expect(compare(lifts(), lifts(set(45, 8)))).toBeNull();
    expect(compare(lifts(set(45, 8)), lifts())).toBeNull();
  });
});

describe('too heavy', () => {
  const plan = { sets: 3, leastReps: 8 };
  const three = (kg: number, ...reps: number[]) => lifts(...reps.map((count) => set(kg, count)));

  it.each([
    ['twice below the range', [three(50, 7, 6, 6), three(50, 7, 7, 5)], true],
    ['once only', [three(50, 8, 8, 8), three(50, 7, 6, 6)], false],
    ['one set reached it', [three(50, 7, 6, 6), three(50, 8, 6, 6)], false],
    ['with two weights', [three(52.5, 7, 6, 6), three(50, 7, 6, 6)], false],
    ['with fewer sets than planned', [three(50, 7, 6), three(50, 7, 6)], false],
    ['before the second time', [three(50, 7, 6, 6)], false],
  ])('%s', (...[, sessions, expected]) => {
    expect(isTwiceBelow(sessions, plan)).toBe(expected);
  });
});

describe('"3 × 12"', () => {
  const plan = { sets: 3, mostReps: 12 };
  const three = (...reps: number[]) => reps.map((count) => set(45, count));

  it.each([
    ['every set reached the top', three(12, 12, 12), true],
    ['more than the top', three(13, 12, 15), true],
    ['one repetition is missing', three(12, 12, 11), false],
    ['one set is missing', three(12, 12, 12).slice(1), false],
    ['a set more than planned', [...three(12, 12, 12), set(45, 12)], true],
    ['the set more than planned was shorter', [...three(12, 12, 12), set(45, 8)], false],
    ['one set was lighter', [...three(12, 12, 12).slice(1), set(40, 12)], false],
    ['a warm-up does not spoil it', [set(20, 5, { isWarmup: true }), ...three(12, 12, 12)], true],
    ['no weight to raise', [set(null, 12), set(null, 12), set(null, 12)], false],
    ['an empty bar that weighs nothing', [set(0, 12), set(0, 12), set(0, 12)], false],
    ['nothing was done', [], false],
  ])('%s', (...[, sets, expected]) => {
    expect(isReadyForMore(lifts(...sets), plan)).toBe(expected);
  });

  it('without sets in the plan it is never ready', () => {
    expect(isReadyForMore(lifts(...three(12, 12, 12)), { sets: 0, mostReps: 12 })).toBe(false);
  });

  it('both sides have to reach the top, with the same weight', () => {
    const one = { sets: 1, mostReps: 12 };
    expect(isReadyForMore(lifts(...sides(20, 12, 12)), one)).toBe(true);
    expect(isReadyForMore(lifts(...sides(20, 12, 11)), one)).toBe(false);
    const uneven = [
      set(20, 12, { side: 'left' as const }),
      set(17.5, 12, { side: 'right' as const, samePosition: true }),
    ];
    expect(isReadyForMore(lifts(...uneven), one)).toBe(false);
  });

  it('half a set is not a set', () => {
    expect(isReadyForMore(lifts(set(20, 12, { side: 'left' })), { sets: 1, mostReps: 12 })).toBe(
      false,
    );
  });
});

describe('the strongest workout for weeks', () => {
  const before = (...past: [number, number][]) =>
    past.map(([daysAgo, grams]) => ({ daysAgo, grams }));

  it.each([
    ['stronger than everything in five weeks', 100, before([7, 90], [35, 80]), 5],
    ['a stronger one four weeks ago', 100, before([7, 90], [28, 120]), 4],
    ['an equal one is not beaten', 100, before([7, 90], [28, 100], [42, 10]), 4],
    ['a stronger one last week', 100, before([7, 120], [35, 80]), null],
    ['history shorter than four weeks', 100, before([7, 90], [27, 80]), null],
    ['no history', 100, [], null],
    ['no kilograms at all', 0, before([35, 0]), null],
    ['the nearest of two stronger ones', 100, before([30, 120], [60, 130]), 4],
  ])('%s', (...[, grams, past, expected]) => {
    expect(weeksSinceStronger(grams, past)).toBe(expected);
  });
});
