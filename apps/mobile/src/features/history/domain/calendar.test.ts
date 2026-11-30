import {
  isSameMonth,
  monthOf,
  progressOf,
  shiftMonth,
  spread,
  weeksOf,
  firstDay,
} from './calendar';

const point = (date: string, grams: number, mostReps: number) => ({
  setId: date,
  sessionId: date,
  date,
  grams,
  reps: mostReps,
  mostReps,
});

const drawn = (year: number, month: number) =>
  weeksOf({ year, month }).map((week) => week.map((day) => day?.day ?? '.').join(' '));

describe('a month of the calendar', () => {
  it('begins on Monday', () => {
    expect(drawn(2026, 11)).toEqual([
      '. . . . . . 1',
      '2 3 4 5 6 7 8',
      '9 10 11 12 13 14 15',
      '16 17 18 19 20 21 22',
      '23 24 25 26 27 28 29',
      '30 . . . . . .',
    ]);
  });

  it.each([
    [2027, 2, 4, 28],
    [2028, 2, 5, 29],
    [2026, 12, 5, 31],
  ])('%i-%i has %i weeks and %i days', (...[year, month, weeks, days]) => {
    const all = weeksOf({ year, month });
    expect(all).toHaveLength(weeks);
    expect(all.flat().filter(Boolean)).toHaveLength(days);
  });

  it.each([
    [1, 2026, 12],
    [2, 2027, 1],
    [-10, 2026, 1],
    [-11, 2025, 12],
    [26, 2029, 1],
  ])('%i months from November 2026', (by, year, month) => {
    expect(shiftMonth({ year: 2026, month: 11 }, by)).toEqual({ year, month });
  });

  it('knows its own days', () => {
    const november = { year: 2026, month: 11 };
    expect(monthOf(firstDay(november))).toEqual(november);
    expect(isSameMonth(november, { year: 2026, month: 11 })).toBe(true);
    expect(isSameMonth(november, { year: 2025, month: 11 })).toBe(false);
    expect(isSameMonth(november, { year: 2026, month: 10 })).toBe(false);
  });
});

describe('the progress of an exercise', () => {
  const points = [point('2026-10-05', 40_000, 12), point('2026-11-30', 47_500, 10)];

  it('is counted from the first point', () => {
    expect(progressOf(points, 'weight')).toEqual({
      values: [40_000, 47_500],
      last: 47_500,
      change: 7_500,
      since: '2026-10-05',
      dates: ['2026-10-05', '2026-11-30'],
    });
    expect(progressOf(points, 'reps')).toMatchObject({ last: 10, change: -2 });
  });

  it('needs two points', () => {
    expect(progressOf([], 'weight')).toBeNull();
    expect(progressOf(points.slice(1), 'weight')).toBeNull();
  });

  it('shows the latest ones', () => {
    const many = Array.from({ length: 60 }, (_, index) => point(`day ${index}`, index, 1));
    const progress = progressOf(many, 'weight');
    expect(progress?.values).toHaveLength(24);
    expect(progress).toMatchObject({ last: 59, change: 23, since: 'day 36' });
  });
});

describe('labels under a chart', () => {
  it.each([
    [[1, 2, 3], 5, [1, 2, 3]],
    [[1, 2, 3, 4, 5, 6, 7, 8, 9], 5, [1, 3, 5, 7, 9]],
    [[1, 2, 3, 4], 2, [1, 4]],
    [[], 5, []],
  ])('%j in %i places', (items, count, expected) => {
    expect(spread(items, count)).toEqual(expected);
  });
});
