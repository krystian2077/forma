import { nextGrams, proposalsFrom, stuckAt, type Facts, type Planned, type Session } from './rules';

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
  substitute: { id: 'other', name: 'Inne' },
  ...changes,
});
const facts = (changes: Partial<Facts> = {}): Facts => ({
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

  it('an exercise on two days is proposed once', () => {
    const one = item({ ready, sessions: [session(2, 45)] });
    expect(told({ items: [one, { ...one, itemId: 'second' }] })).toEqual(['progression:row:day-2']);
  });
});

describe('a plateau', () => {
  const still = [session(24, 45), session(17, 45), session(10, 45), session(3, 45)];

  it('is three weeks and three workouts without anything better', () => {
    expect(stuckAt(still)?.date).toBe('day-24');
    expect(told({ items: [item({ sessions: still })] })).toEqual(['plateau:row:day-24']);
  });

  it.each([
    ['more weight', [...still.slice(0, 3), session(3, 47.5)]],
    ['more repetitions', [...still.slice(0, 3), session(3, 45, 31)]],
    ['one better workout in the middle', [still[0], session(17, 47.5), still[2], still[3]]],
    ['only two workouts', still.slice(0, 3)],
    ['nothing before', still.slice(1)],
  ])('is not when there was: %s', (_name, sessions) => {
    expect(stuckAt(sessions.flatMap((one) => (one ? [one] : [])))).toBeNull();
  });

  it('is the same one every week, until something gets better', () => {
    const rising = [session(52, 40), session(45, 42.5), session(38, 45)];
    const all = [...rising, session(31, 45), ...still];
    expect(stuckAt(all)?.date).toBe('day-38');
    const later = all.map((one) => ({ ...one, daysAgo: one.daysAgo + 7 }));
    expect(stuckAt([...later, { ...session(3, 45), date: 'new' }])?.date).toBe('day-38');
  });

  it('three weeks ago to the day is before', () => {
    expect(stuckAt([session(21, 45), session(14, 45), session(7, 45), session(0, 45)])?.date).toBe(
      'day-21',
    );
  });

  it('more repetitions with less weight are not better', () => {
    const lighter = still.map((one, index) =>
      index === 0 ? one : { ...one, grams: 40_000, max: 52_000, totalReps: 45 },
    );
    expect(stuckAt(lighter)?.date).toBe('day-24');
  });

  it('needs something to do instead, and gives way to a progression', () => {
    expect(told({ items: [item({ sessions: still, substitute: null })] })).toEqual([]);
    const ready = { sets: 3, reps: 12 };
    expect(told({ items: [item({ sessions: still, ready })] })).toEqual(['progression:row:day-3']);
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

it('twelve weeks of somebody who stands still propose a change from the fifth week on', () => {
  const seen = Array.from({ length: 12 }, (_, week) => {
    const sessions = Array.from({ length: week + 1 }, (_one, index) =>
      session((week - index) * 7, 40),
    );
    return told({ items: [item({ sessions })] }).length;
  });
  expect(seen).toEqual([0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
});
