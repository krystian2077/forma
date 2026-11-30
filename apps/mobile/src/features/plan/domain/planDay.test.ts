import {
  addItem,
  changeItem,
  changeReps,
  changeRest,
  changeSets,
  changeWidth,
  isComplete,
  minutesOf,
  moveItem,
  newItem,
  removeItem,
  rename,
  replaced,
  toggleWeekday,
  type PlanDay,
} from './planDay';

const item = (id: string) => newItem({ id, exerciseId: `e-${id}`, setType: 'weight_reps' });
const day = (...ids: string[]): PlanDay => ({
  id: 'day',
  name: 'Góra',
  weekdays: [1, 3],
  items: ids.map(item),
});
const ids = ({ items }: PlanDay) => items.map(({ id }) => id).join('');

describe('a day of the plan', () => {
  it('is done on days of the week, in their order', () => {
    expect(toggleWeekday(day(), 2).weekdays).toEqual([1, 2, 3]);
    expect(toggleWeekday(day(), 3).weekdays).toEqual([1]);
    expect(toggleWeekday(toggleWeekday(day(), 1), 3).weekdays).toEqual([]);
  });

  it.each([
    [0, 2, 'bca'],
    [2, 0, 'cab'],
    [1, 1, 'abc'],
    [0, 3, 'abc'],
    [3, 0, 'abc'],
    [-1, 0, 'abc'],
  ])('moves exercise %i to %i', (from, to, expected) => {
    expect(ids(moveItem(day('a', 'b', 'c'), from, to))).toBe(expected);
  });

  it('changes, removes and adds one exercise', () => {
    const start = day('a', 'b');
    expect(changeItem(start, 'b', { sets: 5 }).items.map(({ sets }) => sets)).toEqual([3, 5]);
    expect(ids(removeItem(start, 'a'))).toBe('b');
    expect(ids(addItem(start, item('c')))).toBe('abc');
    expect(ids(start)).toBe('ab');
  });

  it.each([
    ['Góra', true],
    ['', false],
    ['   ', false],
  ])('named %j can be saved: %s', (name, expected) => {
    expect(isComplete(rename(day(), name))).toBe(expected);
  });
});

describe('sets, repetitions and rest', () => {
  it.each([
    [3, 1, 4],
    [1, -1, 1],
    [20, 1, 20],
  ])('%i sets and %i', (sets, by, expected) => {
    expect(changeSets(sets, by)).toBe(expected);
  });

  it.each([
    [[8, 12], 1, [9, 13]],
    [[1, 5], -1, [1, 5]],
    [[96, 100], 1, [96, 100]],
    [[10, 10], -1, [9, 9]],
  ] as const)('%j repetitions and %i', (reps, by, expected) => {
    expect(changeReps(reps, by)).toEqual(expected);
  });

  it.each([
    [[8, 12], 1, [8, 13]],
    [[8, 8], -1, [8, 8]],
    [[8, 100], 1, [8, 100]],
  ] as const)('%j up to %i more', (reps, by, expected) => {
    expect(changeWidth(reps, by)).toEqual(expected);
  });

  it.each([
    [null, 1, 390],
    [null, -1, 330],
    [0, -1, 0],
    [900, 1, 900],
  ])('%s of rest and %i', (rest, by, expected) => {
    expect(changeRest(rest, by)).toBe(expected);
  });
});

describe('a new exercise', () => {
  it.each([
    ['weight_reps', 3, [8, 12], null],
    ['reps_only', 3, [8, 12], null],
    ['time', 3, null, 30],
    ['cardio', 1, null, 30],
  ] as const)('of %s', (...[setType, sets, reps, durationS]) => {
    const made = newItem({ id: 'x', exerciseId: 'e', setType });
    expect(made).toMatchObject({ sets, reps, durationS, restS: null, isUnilateral: null });
  });

  it('in the place of another one keeps how many sets there are', () => {
    const before = { ...item('a'), sets: 5, reps: [6, 8] as const, restS: 90, note: 'ławka 2' };
    const after = replaced({ ...before, isUnilateral: true }, 'other', 'weight_reps');
    expect(after).toMatchObject({ id: 'a', exerciseId: 'other', sets: 5, reps: [6, 8], restS: 90 });
    // Belongs to the exercise that is gone.
    expect(after).toMatchObject({ note: null, isUnilateral: null });
    expect(replaced(before, 'plank', 'time')).toMatchObject({ reps: null, durationS: 30, sets: 5 });
    expect(replaced(before, 'e-a', 'weight_reps')).toBe(before);
  });
});

describe('how long it takes', () => {
  it.each([
    [[], 5],
    [[{ sets: 3, restS: 120 }], 15],
    [[{ sets: 3, restS: null }], 25],
    [Array.from({ length: 5 }, () => ({ sets: 3, restS: 120 })), 45],
  ])('%j is about %i minutes', (items, expected) => {
    expect(minutesOf(items)).toBe(expected);
  });
});
