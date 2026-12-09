import { changeHeight, changeWeight, startingWeight, trendOf, recentChange } from './bodyWeight';

it.each([
  [61_400, 1, 61_500],
  [61_400, -10, 60_400],
  [20_000, -1, 20_000],
  [400_000, 1, 400_000],
])('%i g and %i steps', (grams, steps, expected) => {
  expect(changeWeight(grams, steps)).toBe(expected);
});

it.each([
  [1_680, 1, 1_690],
  [null, 0, 1_700],
  [1_000, -1, 1_000],
  [2_500, 1, 2_500],
])('%s mm and %i cm', (millimeters, by, expected) => {
  expect(changeHeight(millimeters, by)).toBe(expected);
});

it('begins with the last measurement', () => {
  expect(startingWeight([])).toBe(70_000);
  const dates = ['2026-11-01', '2026-11-30'];
  expect(startingWeight(dates.map((date, index) => ({ date, grams: 61_000 + index })))).toBe(
    61_001,
  );
});

describe('the average', () => {
  const day = (index: number, kg: number) => ({
    date: new Date(Date.UTC(2026, 10, 1 + index)).toISOString().slice(0, 10),
    grams: kg * 1000,
  });

  it('is nothing without measurements, and the first one at first', () => {
    expect(trendOf([])).toBeNull();
    expect(trendOf([day(0, 70)])).toBe(70_000);
  });

  it('moves a tenth a day, so one salty day hardly shows', () => {
    expect(trendOf([day(0, 70), day(1, 72)])).toBe(70_200);
    expect(trendOf([day(0, 70), day(3, 72)])).toBe(70_500);
  });

  it('follows a real change within weeks', () => {
    const losing = Array.from({ length: 28 }, (_, index) => day(index, 80 - index * 0.1));
    // Today 77,3 kg; the average is about nine days behind, which is the price of its calm.
    expect(trendOf(losing)).toBeGreaterThan(77_800);
    expect(trendOf(losing)).toBeLessThan(78_400);
  });
});

describe('the recent change', () => {
  const at = (date: string, kilograms: number) => ({ date, grams: kilograms * 1000 });

  it('compares the last measurement with the first one of eight weeks before it', () => {
    const measurements = [
      at('2026-09-01', 64),
      at('2026-10-05', 62.6),
      at('2026-11-02', 62),
      at('2026-11-30', 61.4),
    ];

    expect(recentChange(measurements)).toEqual({ grams: -1200, days: 56 });
  });

  it('needs two measurements in that time', () => {
    expect(recentChange([])).toBeNull();
    expect(recentChange([at('2026-11-30', 61.4)])).toBeNull();
    expect(recentChange([at('2026-08-01', 63), at('2026-11-30', 61.4)])).toBeNull();
  });
});
