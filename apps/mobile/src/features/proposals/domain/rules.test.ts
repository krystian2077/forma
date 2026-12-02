import { nextGrams, proposalsFrom, type Facts, type Planned, type Session } from './rules';

const session = (daysAgo: number, kg: number, totalReps = 30): Session => ({
  daysAgo,
  date: `day-${daysAgo}`,
  max: kg * 1300,
  grams: kg * 1000,
  totalReps,
});
const item = (changes: Partial<Planned> = {}): Planned => ({
  itemId: 'item',
  exerciseId: 'row',
  name: 'Wiosłowanie',
  dayName: 'Góra',
  sets: 3,
  part: 'back',
  isDumbbell: false,
  sessions: [],
  ready: null,
  leastReps: null,
  fromReps: 8,
  below: null,
  ...changes,
});
const facts = (changes: Partial<Facts> = {}): Facts => ({
  isReturning: false,
  items: [],
  planId: 'plan',
  planDays: 10,
  load: [],
  swaps: [],
  ...changes,
});
const told = (changes: Partial<Facts>) => proposalsFrom(facts(changes)).map(({ key }) => key);

describe('the next weight', () => {
  it.each([
    [45, false, 47.5],
    [45, true, 47],
    [10, true, 12],
    [8, true, 9],
    [8, false, 10.5],
  ])('after %s kg (dumbbell: %s) is %s kg', (kg, isDumbbell, next) => {
    expect(nextGrams(kg * 1000, isDumbbell)).toBe(next * 1000);
  });
});

describe('progression', () => {
  const ready = { sets: 3, reps: 12 };

  it('is proposed once everything planned was done', () => {
    const items = [item({ ready, sessions: [session(9, 42.5), session(2, 45)] })];
    expect(proposalsFrom(facts({ items }))).toEqual([
      {
        kind: 'progression',
        key: 'progression:row:day-2',
        itemId: 'item',
        exerciseId: 'row',
        name: 'Wiosłowanie',
        grams: 47_500,
        sets: 3,
        reps: 12,
        why: 'top',
      },
    ]);
  });

  it.each([
    ['not done in full', { ready: null, sessions: [session(2, 45)] }],
    ['never done', { ready, sessions: [] }],
    ['without a weight', { ready, sessions: [session(2, 0)] }],
  ])('is not for an exercise %s', (_name, changes) => {
    expect(told({ items: [item(changes)] })).toEqual([]);
  });

  it.each([
    [25, false, true],
    [22.5, false, false],
    [10, false, false],
    [8, true, false],
    [10, true, false],
    [20, true, true],
  ])('a step from %s kg (dumbbell: %s) is proposed: %s', (kg, isDumbbell, isProposed) => {
    const items = [item({ ready, isDumbbell, sessions: [session(2, kg)] })];
    expect(told({ items })).toHaveLength(isProposed ? 1 : 0);
  });

  it.each([
    [12, 0],
    [17, 0],
    [18, 1],
    [20, 1],
  ])('a big step from 10 kg after %i repetitions is proposed %i times', (leastReps, times) => {
    // 12,5 kg is 25% more: 8 repetitions with it equal about 18 with 10 kg.
    const items = [item({ ready, leastReps, sessions: [session(2, 10)] })];
    const found = proposalsFrom(facts({ items }));
    expect(found).toHaveLength(times);
    if (times) expect(found).toMatchObject([{ grams: 12_500, why: 'earned' }]);
  });

  it.each([
    [45, false, 42.5],
    [100, false, 90],
    [20, true, 18],
    [9, true, 8],
    [5, false, 2.5],
    [2.5, false, null],
    [1, true, null],
  ])('%s kg (dumbbell: %s) that is too heavy twice becomes %s kg', (kg, isDumbbell, lower) => {
    const items = [item({ below: 8, isDumbbell, sessions: [session(9, kg), session(2, kg)] })];
    expect(proposalsFrom(facts({ items })).map((one) => 'grams' in one && one.grams)).toEqual(
      lower === null ? [] : [lower * 1000],
    );
  });

  it('says nothing about an exercise not done for four weeks', () => {
    expect(told({ items: [item({ ready, sessions: [session(29, 45)] })] })).toEqual([]);
    expect(told({ items: [item({ ready, sessions: [session(28, 45)] })] })).toHaveLength(1);
  });

  it('waits while somebody is coming back after a break', () => {
    const items = [item({ ready, sessions: [session(2, 45)] })];
    expect(told({ items, isReturning: true })).toEqual([]);
  });

  it('an exercise on two days is proposed once', () => {
    const one = item({ ready, sessions: [session(2, 45)] });
    expect(told({ items: [one, { ...one, itemId: 'second' }] })).toEqual(['progression:row:day-2']);
  });
});

describe('standing still', () => {
  it('is not diagnosed: the rule could not tell it from progress', () => {
    const sessions = [session(24, 45), session(17, 45), session(10, 45), session(3, 45)];
    expect(told({ items: [item({ sessions })] })).toEqual([]);
  });
});

describe('a swap done again and again', () => {
  const swaps = (times: number) => [
    { from: 'row', itemId: null, to: { id: 'tbar', name: 'T-bar' }, times },
  ];

  it('is proposed for good after the third time', () => {
    expect(told({ items: [item()], swaps: swaps(2) })).toEqual([]);
    expect(told({ items: [item()], swaps: swaps(3) })).toEqual(['swap:row:tbar']);
  });

  it('is proposed where it was done', () => {
    const items = [item({ itemId: 'a' }), item({ itemId: 'b' })];
    const place = (itemId: string | null) =>
      proposalsFrom(facts({ items, swaps: swaps(3).map((one) => ({ ...one, itemId })) }))[0]
        ?.itemId;
    expect([place('b'), place('a'), place('gone'), place(null)]).toEqual(['b', 'a', 'a', 'a']);
  });

  it('yields to a new weight for the same exercise', () => {
    const items = [item({ ready: { sets: 3, reps: 12 }, sessions: [session(2, 45)] })];
    expect(told({ items, swaps: swaps(3) })).toEqual(['progression:row:day-2']);
  });

  it('comes once the new weight was answered', () => {
    const items = [item({ ready: { sets: 3, reps: 12 }, sessions: [session(2, 45)] })];
    const open = (one: { key: string }) => !one.key.startsWith('progression');
    expect(proposalsFrom(facts({ items, swaps: swaps(3) }), open).map(({ key }) => key)).toEqual([
      'swap:row:tbar',
    ]);
  });

  it('is not when the other one is in the plan, or the first one no longer is', () => {
    const both = [item(), item({ itemId: 'b', exerciseId: 'tbar' })];
    expect(told({ items: both, swaps: swaps(3) })).toEqual([]);
    expect(told({ items: [item({ exerciseId: 'x' })], swaps: swaps(3) })).toEqual([]);
  });
});

describe('a review', () => {
  const load = [
    { part: 'back', sets: 18 },
    { part: 'shoulders', sets: 6 },
    { part: 'chest', sets: 9 },
    { part: 'abs', sets: 0 },
  ];
  const press = item({
    itemId: 'press',
    exerciseId: 'press',
    part: 'shoulders',
    dayName: 'Góra B',
    // Trained lately: a review is for a plan in use.
    sessions: [session(3, 20)],
  });

  it('comes every six weeks, about what gets the least', () => {
    expect(told({ items: [press], load, planDays: 41 })).toEqual([]);
    expect(proposalsFrom(facts({ items: [press], load, planDays: 42 }))).toMatchObject([
      { kind: 'review', key: 'review:plan:1', part: 'shoulders', partSets: 6, dayName: 'Góra B' },
    ]);
    expect(told({ items: [press], load, planDays: 84 })).toEqual(['review:plan:2']);
  });

  it('looks for the next part when there is nowhere to add', () => {
    const fly = item({ itemId: 'fly', exerciseId: 'fly', part: 'chest' });
    const full = { ...press, sets: 4 };
    expect(proposalsFrom(facts({ items: [full, fly], load, planDays: 50 }))).toMatchObject([
      { kind: 'review', part: 'chest', itemId: 'fly' },
    ]);
    expect(told({ items: [full], load, planDays: 50 })).toEqual([]);
  });

  it('waits while nobody trains with the plan', () => {
    const idle = { ...press, sessions: [session(30, 20)] };
    expect(told({ items: [idle], load, planDays: 50 })).toEqual([]);
  });

  it('what nobody trains is not a weakness but a choice', () => {
    const crunch = item({ part: 'abs' });
    expect(told({ items: [crunch], load: [{ part: 'abs', sets: 0 }], planDays: 50 })).toEqual([]);
  });

  it('a balanced plan has nothing to add', () => {
    expect(told({ items: [press], load: [{ part: 'shoulders', sets: 10 }], planDays: 50 })).toEqual(
      [],
    );
  });
});

it('twelve weeks of somebody who gets stronger every week propose nothing but progress', () => {
  for (let week = 1; week <= 12; week += 1) {
    const sessions = Array.from({ length: week }, (_, index) =>
      session((week - 1 - index) * 7, 40 + index * 2.5),
    );
    const kinds = proposalsFrom(facts({ items: [item({ sessions })] })).map(({ kind }) => kind);
    expect(kinds).toEqual([]);
  }
});
