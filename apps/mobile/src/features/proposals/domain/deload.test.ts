import { LocalDate } from '@/core/domain/LocalDate';

import { deloadOf, fewerReps, isLighterNow, isStalled, lighterWeekAfter } from './deload';
import { facts, item, session } from './testing/facts';
import { proposalsFrom } from './rules';

/** One workout a week for five weeks, the oldest first, with these weights and repetitions. */
const weekly = (kgs: readonly number[], reps: readonly number[] = kgs.map(() => 30)) =>
  kgs.map((kg, index) => session((kgs.length - 1 - index) * 7 + 1, kg, reps[index]));

const place = (exerciseId: string, kgs: readonly number[]) =>
  item({ itemId: exerciseId, exerciseId, sessions: weekly(kgs) });
/** Two weeks weaker by about 5%. */
const weaker = (exerciseId: string) => place(exerciseId, [44, 44, 44, 42, 42]);
const flat = (exerciseId: string) => place(exerciseId, [40, 40, 40, 40, 40]);
const rising = (exerciseId: string) => place(exerciseId, [40, 41, 42, 43, 44]);

describe('an exercise that stands still', () => {
  it('is weaker in the last two weeks than in the two before, on average', () => {
    expect(isStalled({ sessions: weekly([44, 44, 44, 42, 42]) })).toBe(true);
    expect(isStalled({ sessions: weekly([40, 46, 44, 44, 42]) })).toBe(true);
  });

  it('is not one that stays where it is, or falls less than a day can differ', () => {
    expect(isStalled({ sessions: weekly([40, 40, 40, 40, 40]) })).toBe(false);
    expect(isStalled({ sessions: weekly([40, 40, 40, 39.5, 39.5]) })).toBe(false);
    expect(isStalled({ sessions: weekly([40, 41, 42, 43, 44]) })).toBe(false);
  });

  it('needs a workout in both halves of the four weeks', () => {
    expect(isStalled({ sessions: [session(20, 44), session(16, 44)] })).toBe(false);
    expect(isStalled({ sessions: [session(3, 40), session(1, 40)] })).toBe(false);
  });
});

describe('fewer repetitions', () => {
  const sessions = (reps: readonly number[], kg = 40) =>
    reps.map((total, index) => session((reps.length - 1 - index) * 7 + 1, kg, total));

  it('fall by more than a tenth two weeks in a row, with the same weight', () => {
    expect(fewerReps([item({ sessions: sessions([100, 85, 70]) })])).toBeCloseTo(0.3);
  });

  it.each([
    ['once', [100, 100, 80]],
    ['by a tenth exactly', [100, 90, 81]],
    ['growing', [70, 85, 100]],
  ])('do not count %s', (_, reps) => {
    expect(fewerReps([item({ sessions: sessions(reps) })])).toBeNull();
  });

  it('do not count after more weight: that is progress', () => {
    const heavier = [session(15, 40, 36), session(8, 42.5, 30), session(1, 45, 24)];
    expect(fewerReps([item({ sessions: heavier })])).toBeNull();
  });

  it('need the exercise in each of the three weeks', () => {
    expect(fewerReps([item({ sessions: [session(15, 40, 100), session(1, 40, 50)] })])).toBeNull();
  });
});

describe('a lighter week', () => {
  const three = [weaker('a'), weaker('b'), weaker('c')];

  it('is proposed after four weeks when most exercises, three at least, got weaker', () => {
    expect(proposalsFrom(facts({ items: [...three, flat('d')], planDays: 30 }))).toEqual([
      { kind: 'deload', key: 'deload:plan:1', stalled: 3, drop: 0 },
    ]);
  });

  it('is proposed when the repetitions fall two weeks in a row', () => {
    const items = [item({ sessions: weekly([40, 40, 40, 40, 40], [30, 30, 30, 26, 22]) })];
    expect(deloadOf({ ...facts({ items }), sinceLighterWeek: null })).toEqual([
      { kind: 'deload', key: 'deload:plan:0', stalled: 0, drop: 27 },
    ]);
  });

  it.each([
    ['two exercises got weaker', [weaker('a'), weaker('b'), rising('c')]],
    ['one exercise is at two places', [weaker('a'), { ...weaker('a'), itemId: 'x' }, weaker('b')]],
    ['three of seven got weaker', [...three, flat('d'), flat('e'), rising('f'), rising('g')]],
    [
      'training is younger than four weeks',
      three.map((one) => ({ ...one, sessions: one.sessions.slice(2) })),
    ],
  ])('is not proposed when %s', (_, items) => {
    expect(proposalsFrom(facts({ items }))).toEqual([]);
  });

  it.each([
    ['it is coming', -10],
    ['it lasts', -3],
    ['it was three weeks ago', 21],
  ])('is not proposed again while %s', (_, sinceLighterWeek) => {
    expect(proposalsFrom(facts({ items: three, sinceLighterWeek }))).toEqual([]);
  });

  it('is proposed again four weeks after the last one', () => {
    const kinds = proposalsFrom(facts({ items: three, sinceLighterWeek: 28 })).map((p) => p.kind);
    expect(kinds).toEqual(['deload']);
  });

  it('keeps every other proposal quiet while it lasts', () => {
    const ready = { sets: 3, reps: 12 };
    const items = [item({ ready, sessions: [session(2, 45)] })];
    expect(proposalsFrom(facts({ items, sinceLighterWeek: -2 }))).toEqual([]);
    expect(proposalsFrom(facts({ items, sinceLighterWeek: 1 }))).toHaveLength(1);
  });

  it('is not proposed after a break', () => {
    expect(proposalsFrom(facts({ items: three, isReturning: true }))).toEqual([]);
  });

  it('comes before the proposals for single exercises', () => {
    const ready = { sets: 3, reps: 12 };
    const one = item({ itemId: 'd', exerciseId: 'd', ready, sessions: [session(2, 45)] });
    const kinds = proposalsFrom(facts({ items: [...three, one] })).map(({ kind }) => kind);
    expect(kinds).toEqual(['deload', 'progression']);
  });
});

describe('the week it lasts', () => {
  const day = (text: string) => {
    const parsed = LocalDate.parse(text);
    if (!parsed.ok) throw new Error(text);
    return parsed.value;
  };

  it.each([
    ['2026-12-09', '2026-12-14', '2026-12-20'],
    ['2026-12-13', '2026-12-14', '2026-12-20'],
    ['2026-12-14', '2026-12-21', '2026-12-27'],
  ])('accepted on %s is from %s to %s', (accepted, first, last) => {
    const week = lighterWeekAfter(day(accepted));
    expect([week.first.toString(), week.last.toString()]).toEqual([first, last]);
  });

  it.each([
    [null, false],
    [-7, false],
    [-6, true],
    [0, true],
    [1, false],
  ])('%s days after its last day is lighter: %s', (since, isNow) => {
    expect(isLighterNow(since)).toBe(isNow);
  });
});
