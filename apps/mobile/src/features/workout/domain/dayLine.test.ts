import { LocalDate } from '@/core/domain/LocalDate';

import { dayLineOf, type LineFacts } from './dayLine';
import type { PlannedDay } from './overview';

const day = (text: string): LocalDate => {
  const parsed = LocalDate.parse(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
};
// A Monday.
const TODAY = day('2026-11-30');
const legs: PlannedDay = {
  id: 'legs',
  name: 'Nogi',
  weekdays: [1],
  position: 0,
  exercises: ['RDL'],
  sets: 3,
};
const upper: PlannedDay = { ...legs, id: 'upper', name: 'Góra', weekdays: [2], position: 1 };
const done = (days: number, planDayId: string | null = 'legs') => ({
  planDayId,
  date: TODAY.plusDays(-days),
});
const facts = (changes: Partial<LineFacts> = {}): LineFacts => ({
  overview: { today: { day: legs, isDone: false, daysAgo: 7 }, upcoming: [] },
  sessions: [done(7), done(14), done(21)],
  days: [legs, upper],
  today: TODAY,
  hour: 9,
  recovery: null,
  ...changes,
});

it('says how much lighter after a break, on a day of training only', () => {
  expect(dayLineOf(facts({ recovery: 15 }))).toEqual({ kind: 'recovery', percent: 15 });
  const free = { today: null, upcoming: [] };
  expect(dayLineOf(facts({ recovery: 15, overview: free })).kind).toBe('last');
});

it('in the evening tells what tomorrow brings, once today is done or free', () => {
  const tomorrow = { weekday: 2 as const, day: upper };
  const doneToday = { today: { day: legs, isDone: true, daysAgo: 0 }, upcoming: [tomorrow] };
  expect(dayLineOf(facts({ overview: doneToday, hour: 19 }))).toEqual({
    kind: 'tomorrow',
    day: upper,
  });
  expect(dayLineOf(facts({ overview: doneToday, hour: 18 })).kind).toBe('last');
  const open = { ...doneToday, today: { day: legs, isDone: false, daysAgo: 7 } };
  expect(dayLineOf(facts({ overview: open, hour: 20 })).kind).toBe('last');
  const later = { ...doneToday, upcoming: [{ weekday: 4 as const, day: upper }] };
  expect(dayLineOf(facts({ overview: later, hour: 20 })).kind).toBe('last');
});

it.each([0, 1, 2] as const)('counts the first workouts: %i', (count) => {
  expect(dayLineOf(facts({ sessions: [done(1), done(2)].slice(0, count) }))).toEqual({
    kind: 'first',
    count,
  });
});

it('otherwise names the last workout, also one outside the plan', () => {
  expect(dayLineOf(facts())).toEqual({ kind: 'last', name: 'Nogi', daysAgo: 7 });
  const free = [done(9), done(3, null), done(20)];
  expect(dayLineOf(facts({ sessions: free }))).toEqual({ kind: 'last', name: null, daysAgo: 3 });
});

it('brings the note of the last time this day was done, for those who keep notes', () => {
  const sessions = [
    { ...done(14), note: 'za lekko' },
    { ...done(7), note: ' Pauza na dole, łokcie przy ciele. ' },
    { ...done(3, 'upper'), note: 'inny dzień' },
  ];
  expect(dayLineOf(facts({ sessions, hasNotes: true }))).toEqual({
    kind: 'message',
    text: 'Pauza na dole, łokcie przy ciele.',
    daysAgo: 7,
  });
  expect(dayLineOf(facts({ sessions })).kind).toBe('last');
  expect(dayLineOf(facts({ sessions, hasNotes: true, recovery: 15 })).kind).toBe('recovery');
  const empty = [{ ...done(7), note: '  ' }, done(14), done(21)];
  expect(dayLineOf(facts({ sessions: empty, hasNotes: true })).kind).toBe('last');
});

it('asks for the weight in the morning only of those who asked for a reminder', () => {
  expect(dayLineOf(facts({ isUnweighed: true, hour: 7 }))).toEqual({ kind: 'weight' });
  expect(dayLineOf(facts({ isUnweighed: true, hour: 11 })).kind).toBe('last');
  expect(dayLineOf(facts({ isUnweighed: true, hour: 3 })).kind).toBe('last');
  expect(dayLineOf(facts({ hour: 7 })).kind).toBe('last');
  expect(dayLineOf(facts({ isUnweighed: true, hour: 7, recovery: 15 })).kind).toBe('recovery');
});
