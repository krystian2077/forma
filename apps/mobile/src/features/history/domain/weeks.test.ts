import { LocalDate } from '@/core/domain/LocalDate';

import { weeksInARow, weeksUpTo } from './weeks';

const day = (text: string): LocalDate => {
  const parsed = LocalDate.parse(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
};
const workout = (date: string, sets = 10, grams = 1000) => ({ date: day(date), sets, grams });
/** A Wednesday. */
const TODAY = day('2026-11-25');

describe('weeks', () => {
  it('are counted from Monday, the current one is the last', () => {
    const weeks = weeksUpTo(TODAY, 3, [
      workout('2026-11-23', 4, 400),
      workout('2026-11-29', 3, 300),
      workout('2026-11-22', 8, 800),
      workout('2026-11-08', 99, 99),
    ]);
    expect(weeks.map(({ monday }) => monday.toString())).toEqual([
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
    ]);
    expect(weeks.map(({ workouts, sets, grams }) => [workouts, sets, grams])).toEqual([
      [0, 0, 0],
      [1, 8, 800],
      [2, 7, 700],
    ]);
  });
});

describe('weeks in a row', () => {
  it.each([
    [[], 0],
    [['2026-11-24'], 1],
    [['2026-11-18'], 1],
    [['2026-11-18', '2026-11-24'], 2],
    [['2026-11-22', '2026-11-09', '2026-11-24'], 3],
    [['2026-11-11'], 0],
    [['2026-11-24', '2026-11-11'], 1],
    [['2026-11-24', '2026-11-24', '2026-11-23'], 1],
  ])('%s make %s', (dates, expected) => {
    expect(
      weeksInARow(
        TODAY,
        dates.map((date) => workout(date)),
      ),
    ).toBe(expected);
  });

  it('go across a new year', () => {
    const dates = ['2026-12-21', '2026-12-28', '2027-01-04'].map((date) => workout(date));
    expect(weeksInARow(day('2027-01-06'), dates)).toBe(3);
  });
});
