import { LocalDate } from '@/core/domain/LocalDate';

import { choiceFor, lighter, lighterValues, recoveryOf } from './recovery';

const day = (text: string): LocalDate => {
  const parsed = LocalDate.parse(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
};
const TODAY = day('2026-11-30');
const ago = (days: number) => ({ date: TODAY.plusDays(-days) });
const recovery = (days: readonly number[], chosen = '') =>
  recoveryOf({ today: TODAY, sessions: days.map(ago), chosen });

describe('a break', () => {
  it.each([
    [0, null],
    [13, null],
    [14, 15],
    [27, 15],
    [28, 25],
    [55, 25],
    [56, 35],
    [400, 35],
  ])('of %s days makes the weights lighter by %s%%', (days, percent) => {
    expect(recovery([days])?.percent ?? null).toBe(percent);
  });

  it('is counted from the last workout, in whatever order they come', () => {
    expect(recovery([60, 20, 40])).toEqual({ days: 20, percent: 15 });
    expect(recovery([20, 2])).toBeNull();
  });

  it('is none before the first workout', () => {
    expect(recovery([])).toBeNull();
    expect(choiceFor({ sessions: [] }, 10)).toBe('');
  });

  it('a choice counts for this break only', () => {
    const sessions = [ago(20)];
    const chosen = choiceFor({ sessions }, 20);
    expect(recovery([20], chosen)?.percent).toBe(20);
    expect(recovery([20], choiceFor({ sessions }, 0))?.percent).toBe(0);
    expect(recovery([30], chosen)?.percent).toBe(25);
  });
});

describe('a lighter weight', () => {
  it.each([
    [50_000, 15, 42_500],
    [60_000, 15, 50_000],
    [47_500, 25, 35_000],
    [100_000, 35, 65_000],
    [20_000, 10, 17_500],
    [10_000, 15, 8_500],
    [8_000, 15, 6_500],
    [1_000, 35, 500],
    [500, 35, 500],
    [250, 35, 250],
    [0, 35, 0],
  ])('%s g by %s%% is %s g', (grams, percent, expected) => {
    expect(lighter(grams, percent)).toBe(expected);
  });

  it('is never heavier and never nothing', () => {
    for (let grams = 250; grams <= 200_000; grams += 250) {
      for (const percent of [10, 15, 20, 25, 35]) {
        const result = lighter(grams, percent);
        expect(result).toBeLessThanOrEqual(grams);
        expect(result).toBeGreaterThan(0);
      }
    }
  });

  it('is for both sides, but not for a band and not for what has no weight', () => {
    expect(
      lighterValues({ left: { grams: 20_000, reps: 10 }, right: { grams: 22_500, reps: 9 } }, 15),
    ).toEqual({ left: { grams: 15_000, reps: 10 }, right: { grams: 17_500, reps: 9 } });
    const band = { both: { grams: 15_000, reps: 8, load: 'band' as const } };
    const body = { both: { grams: null, reps: 12 } };
    expect(lighterValues(band, 15)).toEqual(band);
    expect(lighterValues(body, 15)).toEqual(body);
  });

  it('by nothing is the same object', () => {
    const values = { both: { grams: 20_000, reps: 10 } };
    expect(lighterValues(values, 0)).toBe(values);
  });
});
