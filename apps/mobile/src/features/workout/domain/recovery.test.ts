import { LocalDate } from '@/core/domain/LocalDate';

import { choiceFor, lighter, lighterFor, lighterValues, recoveryOf } from './recovery';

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
    expect(recovery([60, 20, 40])).toMatchObject({ days: 20, percent: 15, back: null });
  });

  it('is none before the first workout', () => {
    expect(recovery([])).toBeNull();
  });

  it.each([
    [[25, 0], 15],
    [[20, 6], 15],
    [[20, 6, 4, 2], 15],
    [[21, 7], null],
    [[20, 7], null],
    [[40, 12, 3], null],
    [[60, 30, 10, 5], null],
  ])('done %j days ago: the week after it is lighter by %s%%', (days, percent) => {
    expect(recovery(days)?.percent ?? null).toBe(percent);
  });

  it('an exercise done since the return is not made lighter twice', () => {
    const found = recovery([20, 3]);
    if (!found) throw new Error('a break');
    expect(found.back?.toString()).toBe(ago(3).date.toString());
    expect(lighterFor(found, null)).toBe(15);
    expect(lighterFor(found, ago(25).date)).toBe(15);
    expect(lighterFor(found, ago(20).date)).toBe(15);
    expect(lighterFor(found, ago(3).date)).toBe(0);
  });

  it('a choice counts for this break only', () => {
    const choice = (days: number, percent: number) => choiceFor({ last: ago(days).date }, percent);
    const chosen = choice(20, 20);
    expect(recovery([20], chosen)?.percent).toBe(20);
    expect(recovery([20], choice(20, 0))?.percent).toBe(0);
    expect(recovery([30], chosen)?.percent).toBe(25);
  });
});

describe('a lighter weight', () => {
  it.each([
    ['barbell', 50_000, 15, 42_500],
    ['barbell', 60_000, 15, 50_000],
    ['barbell', 47_500, 25, 35_000],
    ['barbell', 100_000, 35, 65_000],
    ['machine', 20_000, 10, 17_500],
    ['machine', 8_000, 15, 5_000],
    ['dumbbell', 10_000, 15, 8_000],
    ['dumbbell', 8_000, 15, 6_000],
    ['dumbbell', 24_000, 15, 20_000],
    ['dumbbell', 1_000, 35, 1_000],
    ['kettlebell', 16_000, 25, 12_000],
    ['kettlebell', 8_000, 35, 4_000],
    ['barbell', 250, 35, 250],
    ['barbell', 0, 35, 0],
  ])('%s: %s g by %s%% is %s g', (...[equipment, grams, percent, expected]) => {
    expect(lighter(grams, percent, equipment)).toBe(expected);
  });

  it('is never heavier and never nothing', () => {
    for (let grams = 250; grams <= 200_000; grams += 250) {
      for (const percent of [10, 15, 20, 25, 35]) {
        for (const equipment of ['barbell', 'dumbbell', 'kettlebell']) {
          const result = lighter(grams, percent, equipment);
          expect(result).toBeLessThanOrEqual(grams);
          expect(result).toBeGreaterThan(0);
        }
      }
    }
  });

  it('is for both sides, but not for a band and not for what has no weight', () => {
    expect(
      lighterValues(
        { left: { grams: 20_000, reps: 10 }, right: { grams: 22_500, reps: 9 } },
        15,
        'barbell',
      ),
    ).toEqual({ left: { grams: 15_000, reps: 10 }, right: { grams: 17_500, reps: 9 } });
    const band = { both: { grams: 15_000, reps: 8, load: 'band' as const } };
    const body = { both: { grams: null, reps: 12 } };
    expect(lighterValues(band, 15, 'bodyweight')).toEqual(band);
    expect(lighterValues(body, 15, 'bodyweight')).toEqual(body);
  });

  it('by nothing is the same object', () => {
    const values = { both: { grams: 20_000, reps: 10 } };
    expect(lighterValues(values, 0, 'barbell')).toBe(values);
  });
});
