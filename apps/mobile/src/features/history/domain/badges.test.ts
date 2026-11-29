import { LocalDate } from '@/core/domain/LocalDate';

import { badgesFor, type BadgeInput } from './badges';

const day = (text: string) => {
  const date = LocalDate.parse(text);
  if (!date.ok) throw new Error(text);
  return date.value;
};

const quiet: BadgeInput = {
  date: day('2026-11-26'),
  firstDate: day('2026-11-26'),
  workouts: 1,
  grams: 0,
  hasWeightRecord: false,
  hasRepsRecord: false,
  isWeekFull: false,
  hadFullWeek: () => false,
  hasLeveledUp: false,
  isBalanced: false,
};

const kinds = (input: Partial<BadgeInput>) =>
  badgesFor({ ...quiet, ...input }).map(({ kind, level }) =>
    level === null ? kind : `${kind} ${level}`,
  );

describe('badges', () => {
  it('begin with the first workout', () => expect(kinds({})).toEqual(['start']));

  it.each([
    [9, []],
    [10, [10]],
    [24, [10]],
    [25, [10, 25]],
    [250, [10, 25, 50, 100, 250]],
  ])('%i workouts', (workouts, levels) => {
    expect(kinds({ workouts })).toEqual(['start', ...levels.map((n) => `workouts ${n}`)]);
  });

  it.each([
    [999_999, []],
    [1_000_000, [1]],
    [10_000_000, [1, 10]],
    [100_000_000, [1, 10, 50, 100]],
  ])('%i grams', (grams, levels) => {
    expect(kinds({ grams })).toEqual(['start', ...levels.map((n) => `tons ${n}`)]);
  });

  it.each([
    ['2026-12-25', []],
    ['2026-12-26', ['months 1']],
    ['2027-02-25', ['months 1']],
    ['2027-02-26', ['months 1', 'months 3']],
    ['2027-11-25', ['months 1', 'months 3']],
    ['2027-11-26', ['months 1', 'months 3', 'months 12']],
  ])('a month, a quarter and a year, on %s', (date, expected) => {
    expect(kinds({ date: day(date) })).toEqual(['start', ...expected]);
  });

  it('a month that has no such day ends with its last one', () => {
    const firstDate = day('2027-01-31');
    expect(kinds({ firstDate, date: day('2027-02-27') })).toEqual(['start']);
    expect(kinds({ firstDate, date: day('2027-02-28') })).toEqual(['start', 'months 1']);
  });

  it('what happened today', () => {
    expect(
      kinds({ hasWeightRecord: true, hasRepsRecord: true, hasLeveledUp: true, isBalanced: true }),
    ).toEqual(['start', 'record', 'repsRecord', 'levelUp', 'balance']);
  });

  it('a full week may be earned every week', () => {
    const keyIn = (date: string) =>
      badgesFor({ ...quiet, isWeekFull: true, date: day(date), firstDate: day(date) }).find(
        ({ kind }) => kind === 'fullWeek',
      )?.key;
    expect(keyIn('2026-11-23')).toBe('fullWeek:2026-11-23');
    expect(keyIn('2026-11-29')).toBe('fullWeek:2026-11-23');
    expect(keyIn('2026-11-30')).toBe('fullWeek:2026-11-30');
  });

  it.each([
    [1, []],
    [2, [2]],
    [3, [2]],
    [4, [2, 4]],
    [12, [2, 4, 8, 12]],
  ])('%i full weeks in a row', (weeks, levels) => {
    const monday = quiet.date.startOfWeek();
    const hadFullWeek = (week: LocalDate) => {
      const ago = week.daysUntil(monday) / 7;
      return ago >= 1 && ago < weeks;
    };
    const streaks = kinds({ isWeekFull: true, hadFullWeek }).filter((kind) => /^weeks/.test(kind));
    expect(streaks).toEqual(levels.map((n) => `weeks ${n}`));
  });

  it('a broken streak starts again', () => {
    const missed = quiet.date.startOfWeek().plusDays(-14);
    const found = kinds({ isWeekFull: true, hadFullWeek: (week) => !week.equals(missed) });
    expect(found).toContain('weeks 2');
    expect(found).not.toContain('weeks 4');
  });

  it('past weeks alone are no streak', () => {
    expect(kinds({ hadFullWeek: () => true })).toEqual(['start']);
  });

  it('have keys of their own, so that each is kept once', () => {
    const all = badgesFor({
      ...quiet,
      workouts: 250,
      grams: 1e9,
      date: day('2030-01-01'),
      hasWeightRecord: true,
      hasRepsRecord: true,
      isWeekFull: true,
      hadFullWeek: () => true,
      hasLeveledUp: true,
      isBalanced: true,
    });
    expect(new Set(all.map(({ key }) => key)).size).toBe(all.length);
    expect(all).toHaveLength(22);
  });
});
