import { LocalDate } from '@/core/domain/LocalDate';

import { planProgressOf, type PlanLength } from './progress';

const day = (text: string) => {
  const parsed = LocalDate.parse(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
};

/** Begun on Monday, 2 November 2026, for eight weeks; Mondays and Thursdays. */
const length: PlanLength = { weeks: 8, startedOn: day('2026-11-02') };
const progress = (today: string, done: readonly string[] = [], weeks = 8) =>
  planProgressOf({
    length: { ...length, weeks },
    today: day(today),
    weekdays: [1, 4],
    done: done.map(day),
  });

describe('the progress of a plan', () => {
  it('counts weeks from the day the plan was begun', () => {
    expect(progress('2026-11-02').week).toBe(1);
    expect(progress('2026-11-08').week).toBe(1);
    expect(progress('2026-11-09').week).toBe(2);
    expect(progress('2026-11-26').week).toBe(4);
  });

  it('stays on the last week once the plan is over', () => {
    expect(progress('2026-12-21')).toMatchObject({ week: 8, milestone: { kind: 'last' } });
    expect(progress('2026-12-28')).toMatchObject({ week: 8, milestone: { kind: 'over' } });
  });

  it.each([
    ['2026-11-02', { kind: 'half', week: 5 }],
    ['2026-11-26', { kind: 'half', week: 5 }],
    ['2026-11-30', { kind: 'end', week: 8 }],
    ['2026-12-14', { kind: 'end', week: 8 }],
  ])('on %s says what comes next', (today, milestone) => {
    expect(progress(today).milestone).toEqual(milestone);
  });

  it('halves an odd number of weeks upwards', () => {
    expect(progress('2026-11-02', [], 5).milestone).toEqual({ kind: 'half', week: 4 });
  });

  it('counts the workouts the plan asked for until today, and today once it is done', () => {
    const done = ['2026-11-02', '2026-11-05', '2026-11-09'];
    expect(progress('2026-11-09', done.slice(0, 2))).toMatchObject({ done: 2, planned: 2 });
    expect(progress('2026-11-09', done)).toMatchObject({ done: 3, planned: 3 });
    expect(progress('2026-11-12', done)).toMatchObject({ done: 3, planned: 3 });
  });

  it('does not count workouts from before the plan', () => {
    expect(progress('2026-11-05', ['2026-10-29', '2026-11-02'])).toMatchObject({ done: 1 });
  });
});
