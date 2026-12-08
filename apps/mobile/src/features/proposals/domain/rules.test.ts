import { nextGrams, proposalsFrom, type Planned } from './rules';
import { facts, item, session, told } from './testing/facts';

describe('the next weight', () => {
  it.each([
    [45, 'barbell', 47.5],
    [45, 'dumbbell', 47],
    [10, 'dumbbell', 12],
    [8, 'dumbbell', 9],
    [8, 'cable', 10.5],
    [16, 'kettlebell', 20],
  ])('after %s kg (%s) is %s kg', (kg, equipment, next) => {
    expect(nextGrams(kg * 1000, equipment)).toBe(next * 1000);
  });
});

describe('progression', () => {
  const ready = { sets: 3, reps: 12 };

  it('is proposed once everything planned was done', () => {
    const items = [item({ ready, sessions: [session(9, 42.5), session(2, 45)] })];
    expect(proposalsFrom(facts({ items }))).toEqual([
      {
        kind: 'progression',
        key: 'progression:item:day-2',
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
    [25, 'barbell', true],
    [22.5, 'barbell', false],
    [10, 'barbell', false],
    [8, 'dumbbell', false],
    [10, 'dumbbell', false],
    [20, 'dumbbell', true],
    [40, 'kettlebell', true],
    [16, 'kettlebell', false],
  ])('a step from %s kg (%s) is proposed: %s', (kg, equipment, isProposed) => {
    const items = [item({ ready, equipment, sessions: [session(2, kg)] })];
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
    [45, 'barbell', 42.5],
    [100, 'barbell', 90],
    [20, 'dumbbell', 18],
    [10, 'dumbbell', 9],
    [9, 'dumbbell', 8],
    [16, 'kettlebell', 12],
    [5, 'machine', 2.5],
    [2.5, 'machine', null],
    [1, 'dumbbell', null],
  ])('%s kg (%s) that is too heavy twice becomes %s kg', (kg, equipment, lower) => {
    const items = [item({ below: 8, equipment, sessions: [session(9, kg), session(2, kg)] })];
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

  describe('with added weight', () => {
    // A weighted pull-up: +10 kg on the belt, 80 kg of body.
    const pullUp = (changes: Partial<Planned>) =>
      item({ ready, equipment: 'bodyweight', sessions: [session(2, 10)], ...changes });

    it('a step that is small for the body and the belt together is proposed', () => {
      expect(proposalsFrom(facts({ items: [pullUp({ body: 80_000 })] }))).toMatchObject([
        { grams: 12_500, why: 'top' },
      ]);
    });

    it('without a weighing the step is as big as the belt alone says', () => {
      expect(told({ items: [pullUp({ body: 0 })] })).toEqual([]);
    });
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
      proposalsFrom(facts({ items, swaps: swaps(3).map((one) => ({ ...one, itemId })) }))
        .flatMap((one) => (one.kind === 'swap' ? [one.itemId] : []))
        .at(0);
    expect([place('b'), place('a'), place('gone'), place(null)]).toEqual(['b', 'a', 'a', 'a']);
  });

  it('yields to a new weight for the same exercise', () => {
    const items = [item({ ready: { sets: 3, reps: 12 }, sessions: [session(2, 45)] })];
    expect(told({ items, swaps: swaps(3) })).toEqual(['progression:item:day-2']);
  });

  it('yields to a new weight for the same exercise at another place too', () => {
    const items = [
      item({ itemId: 'a' }),
      item({ itemId: 'b', ready: { sets: 3, reps: 12 }, sessions: [session(2, 45)] }),
    ];
    expect(told({ items, swaps: swaps(3).map((one) => ({ ...one, itemId: 'a' })) })).toEqual([
      'progression:b:day-2',
    ]);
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
