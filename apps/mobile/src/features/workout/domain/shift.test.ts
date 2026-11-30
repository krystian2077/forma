import { LocalDate, type IsoWeekday } from '@/core/domain/LocalDate';

import { missedIn, parseShift, shifted, shiftText } from './shift';

const day = (text: string): LocalDate => {
  const parsed = LocalDate.parse(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
};
/** A Wednesday. */
const TODAY = day('2026-11-25');
const tile = (weekday: IsoWeekday, name = `d${weekday}`) => ({ weekday, day: name });
const week = (text: string) =>
  text.split(' ').map((one) => ({
    ...tile(Number(one[0]) as IsoWeekday),
    state: one.endsWith('x') ? ('done' as const) : ('open' as const),
  }));

describe('the stored answer', () => {
  it('counts in its own week', () => {
    const text = shiftText(TODAY, { from: 1, by: 2 });
    expect(text).toBe('2026-11-23:1:2');
    expect(parseShift(text, TODAY)).toEqual({ from: 1, by: 2 });
    expect(parseShift(text, TODAY.plusDays(4))).toEqual({ from: 1, by: 2 });
    expect(parseShift(text, TODAY.plusDays(5))).toBeNull();
    expect(parseShift('', TODAY)).toBeNull();
  });
});

describe('a shifted week', () => {
  const told = (by: number, from: number, days: readonly IsoWeekday[]) => {
    const { tiles, dropped } = shifted(
      days.map((one) => tile(one)),
      { from, by },
    );
    return `${tiles.map(({ weekday }) => weekday).join('')}|${dropped.join()}`;
  };

  it.each([
    [1, 2, [1, 2, 4, 5], '1356|'],
    [2, 1, [1, 3, 5], '357|'],
    [2, 1, [1, 3, 6], '35|d6'],
    [1, 1, [1, 2, 3, 4, 5, 6, 7], '234567|d7'],
    [0, 1, [1, 3], '13|'],
  ] as const)('by %s from %s', (...[by, from, days, expected]) => {
    expect(told(by, from, days)).toBe(expected);
  });

  it('without an answer stays the same', () => {
    const tiles = [tile(1)];
    expect(shifted(tiles, null).tiles).toBe(tiles);
  });
});

describe('a missed day', () => {
  it.each([
    ['2 4', 2, 1],
    ['1 4', 1, 2],
    ['1 2 4', 2, 1],
    ['1 2x 4', 1, 2],
    ['1x 2x 4', null, null],
    ['3 4', null, null],
    ['4 5', null, null],
    ['1 3x', null, null],
  ])('in %s', (text, weekday, by) => {
    const missed = missedIn(week(text), TODAY, null);
    expect(missed ? [missed.weekday, missed.by] : [null, null]).toEqual([weekday, by]);
  });

  it('is not older than two days', () => {
    expect(missedIn(week('1'), TODAY.plusDays(1), null)).toBeNull();
  });

  it('is asked about once a week', () => {
    expect(missedIn(week('2'), TODAY, { from: 2, by: 0 })).toBeNull();
    expect(missedIn(week('2'), TODAY, { from: 1, by: 1 })).toBeNull();
  });
});
