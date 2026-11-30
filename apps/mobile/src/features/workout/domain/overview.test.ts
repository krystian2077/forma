import { LocalDate } from '@/core/domain/LocalDate';

import { overviewOf, type FinishedSession, type PlannedDay } from './overview';

function date(text: string): LocalDate {
  const parsed = LocalDate.parse(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
}

// Monday, 30 November 2026.
const MONDAY = date('2026-11-30');

const day = (id: string, weekdays: PlannedDay['weekdays'], position: number): PlannedDay => ({
  id,
  name: id,
  weekdays,
  position,
  exercises: ['a', 'b'],
  sets: 6,
});
const PLAN = [
  day('upper', [1, 3], 0),
  day('legs', [2], 1),
  day('glutes', [4], 2),
  day('glutes2', [5], 3),
];
const done = (planDayId: string | null, on: LocalDate): FinishedSession => ({
  planDayId,
  date: on,
});

const overview = (today: LocalDate, sessions: FinishedSession[] = [], days = PLAN) =>
  overviewOf({ today, days, sessions });

describe('today', () => {
  it('is the training planned for the weekday', () => {
    expect(overview(MONDAY).today?.day.id).toBe('upper');
    expect(overview(MONDAY.plusDays(1)).today?.day.id).toBe('legs');
    expect(overview(MONDAY.plusDays(2)).today?.day.id).toBe('upper');
  });

  it('is free when the plan says so', () => {
    expect(overview(MONDAY.plusDays(5)).today).toBeNull();
    expect(overview(MONDAY, [], []).today).toBeNull();
  });

  it('prefers the earlier of two trainings on one day, then the one not done yet', () => {
    const days = [day('evening', [1], 1), day('morning', [1], 0)];
    expect(overview(MONDAY, [], days).today?.day.id).toBe('morning');
    const after = overview(MONDAY, [done('morning', MONDAY)], days);
    expect(after.today).toMatchObject({ day: { id: 'evening' }, isDone: false });
  });

  it('knows that it is done', () => {
    expect(overview(MONDAY).today?.isDone).toBe(false);
    expect(overview(MONDAY, [done('upper', MONDAY)]).today?.isDone).toBe(true);
  });
});

describe('how long ago', () => {
  const ago = (sessions: FinishedSession[]) => overview(MONDAY, sessions).today?.daysAgo;

  it.each([
    [7, 7],
    [1, 1],
    [0, 0],
  ])('%s days', (days, expected) => {
    expect(ago([done('upper', MONDAY.plusDays(-days))])).toBe(expected);
  });

  it('is unknown before the first time', () => {
    expect(ago([])).toBeNull();
    expect(ago([done('legs', MONDAY.plusDays(-1)), done(null, MONDAY)])).toBeNull();
  });

  it('counts from the latest', () => {
    const sessions = [7, 2, 14].map((days) => done('upper', MONDAY.plusDays(-days)));
    expect(ago(sessions)).toBe(2);
  });

  it('never counts from the future, after a change of the time zone', () => {
    expect(ago([done('upper', MONDAY.plusDays(1))])).toBe(0);
  });

  it('survives the change of clocks', () => {
    const sunday = date('2026-10-25');
    const days = [day('upper', [7], 0)];
    const before = [done('upper', sunday.plusDays(-1))];
    expect(overview(sunday, before, days).today?.daysAgo).toBe(1);
  });
});

describe('the week', () => {
  const tiles = (today: LocalDate, sessions: FinishedSession[]) =>
    overview(today, sessions).week.map(({ weekday, state }) => `${weekday} ${state}`);

  it('has a tile for every planned training', () => {
    expect(tiles(MONDAY, [])).toEqual(['1 today', '2 open', '3 open', '4 open', '5 open']);
  });

  it('marks what was done', () => {
    const tuesday = MONDAY.plusDays(1);
    expect(tiles(tuesday, [done('upper', MONDAY)]).slice(0, 2)).toEqual(['1 done', '2 today']);
  });

  it('marks today as done once it is', () => {
    expect(tiles(MONDAY, [done('upper', MONDAY)])[0]).toBe('1 done');
  });

  it('gives a training done on another day to its first open tile', () => {
    const tuesday = MONDAY.plusDays(1);
    const week = tiles(tuesday, [done('upper', tuesday)]);
    expect([week[0], week[2]]).toEqual(['1 done', '3 open']);
  });

  it('prefers the tile of the day it was done on', () => {
    const wednesday = MONDAY.plusDays(2);
    const week = tiles(wednesday, [done('upper', wednesday)]);
    expect([week[0], week[2]]).toEqual(['1 open', '3 done']);
  });

  it('does not count one training twice', () => {
    expect(overview(MONDAY, [done('upper', MONDAY), done('upper', MONDAY)]).doneCount).toBe(2);
    expect(overview(MONDAY, [done('legs', MONDAY), done('legs', MONDAY)]).doneCount).toBe(1);
  });

  it('forgets the previous week on Monday and keeps Sunday', () => {
    const sunday = MONDAY.plusDays(6);
    expect(overview(sunday, [done('upper', MONDAY)]).doneCount).toBe(1);
    expect(overview(sunday.plusDays(1), [done('upper', MONDAY)]).doneCount).toBe(0);
    expect(overview(MONDAY, [done('upper', MONDAY.plusDays(-1))]).doneCount).toBe(0);
  });

  it('ignores trainings outside the plan', () => {
    const sessions = [done(null, MONDAY), done('removed', MONDAY)];
    expect(overview(MONDAY, sessions).doneCount).toBe(0);
  });
});

describe('what comes next', () => {
  const next = (today: LocalDate, days = PLAN) =>
    overview(today, [], days).upcoming.map(({ weekday, day: { id } }) => `${weekday} ${id}`);

  it('are the three trainings after today', () => {
    expect(next(MONDAY)).toEqual(['2 legs', '3 upper', '4 glutes']);
  });

  it('goes over to the next week', () => {
    expect(next(MONDAY.plusDays(3))).toEqual(['5 glutes2', '1 upper', '2 legs']);
    expect(next(MONDAY.plusDays(6))).toEqual(['1 upper', '2 legs', '3 upper']);
  });

  it('does not repeat itself in a short plan', () => {
    expect(next(MONDAY, [day('only', [1], 0)])).toEqual(['1 only']);
    expect(next(MONDAY, [])).toEqual([]);
  });
});

describe('the list to choose from', () => {
  const choices = (sessions: FinishedSession[] = []) => overview(MONDAY, sessions).choices;

  it('has every planned weekday, in the order of the week', () => {
    expect(choices().map(({ weekday, day: { id } }) => `${weekday} ${id}`)).toEqual([
      '1 upper',
      '2 legs',
      '3 upper',
      '4 glutes',
      '5 glutes2',
    ]);
  });

  it('marks today and tells how long ago each one was done', () => {
    const list = choices([done('legs', MONDAY.plusDays(-6))]);
    expect(list.map(({ isToday }) => isToday)).toEqual([true, false, false, false, false]);
    expect(list.map(({ daysAgo }) => daysAgo)).toEqual([null, 6, null, null, null]);
  });

  it('has also a training without a weekday, at the end', () => {
    const days = [day('spare', [], 0), day('upper', [1], 1)];
    const list = overview(MONDAY, [], days).choices;
    expect(list.map(({ weekday, day: { id } }) => [weekday, id])).toEqual([
      [1, 'upper'],
      [null, 'spare'],
    ]);
  });
});

describe('a shifted week', () => {
  const PLAN_135 = [day('a', [1], 0), day('b', [3], 1), day('c', [5], 2)];
  const told = (today: LocalDate, shift: { from: number; by: number }, days = PLAN_135) =>
    overviewOf({ today, days, sessions: [], shift })
      .upcoming.map(({ day: { id }, weekday }) => `${id}${weekday}`)
      .join(' ');

  it('is over on Sunday: the next week goes as planned', () => {
    expect(told(MONDAY.plusDays(6), { from: 1, by: 1 })).toBe('a1 b3 c5');
    expect(told(MONDAY.plusDays(1), { from: 1, by: 1 })).toBe('b4 c6 a1');
  });

  it('what fell out of it comes back in the next one', () => {
    expect(told(MONDAY.plusDays(3), { from: 1, by: 3 })).toBe('b6 a1 c5');
  });
});

describe('a plan that is new', () => {
  const since = (text: string) => PLAN.map((one) => ({ ...one, since: text }));
  const TUESDAY = MONDAY.plusDays(1);

  it('missed nothing before it was there', () => {
    expect(overview(TUESDAY, [], since('2026-11-29')).missed?.day.id).toBe('upper');
    expect(overview(TUESDAY, [], since('2026-11-30')).missed).toBeNull();
    expect(overview(TUESDAY, [], since('2026-12-01')).missed).toBeNull();
  });

  it('is not shifted by an answer about another one', () => {
    const weekdays = (text: string) => {
      const days = since(text);
      const shift = { from: 1, by: 1 };
      return overviewOf({ today: TUESDAY, days, sessions: [], shift }).week.map(
        ({ weekday }) => weekday,
      );
    };
    expect(weekdays('2026-11-29')).toEqual([2, 3, 4, 5, 6]);
    expect(weekdays('2026-12-01')).toEqual([1, 2, 3, 4, 5]);
  });
});
