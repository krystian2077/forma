import { changeHeight, changeWeight, startingWeight } from './bodyWeight';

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
