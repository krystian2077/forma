import { canAdd, MOST_TRIGGERS, timeOf, toTime, triggersOf, type Reminder } from './schedule';

const reminder = (change: Partial<Reminder> = {}): Reminder => ({
  id: 'r',
  title: 'Kreatyna',
  time: '08:05',
  weekdays: [1, 7],
  isEnabled: true,
  ...change,
});

it('rings on every one of its days', () => {
  expect(triggersOf([reminder()])).toEqual([
    { id: 'r:1', title: 'Kreatyna', weekday: 1, hour: 8, minute: 5 },
    { id: 'r:7', title: 'Kreatyna', weekday: 7, hour: 8, minute: 5 },
  ]);
});

it.each([
  ['that is off', { isEnabled: false }],
  ['without days', { weekdays: [] }],
  ['with a time nobody can read', { time: '8 rano' }],
])('one %s does not ring', (_, change) => {
  expect(triggersOf([reminder(change)])).toEqual([]);
});

it('the same day twice rings once', () => {
  expect(triggersOf([reminder({ weekdays: [1, 1] })])).toHaveLength(1);
});

it('never asks for more than the phone keeps, and never for a part of one', () => {
  const daily = (index: number) => reminder({ id: `r${index}`, weekdays: [1, 2, 3, 4, 5, 6, 7] });
  const triggers = triggersOf(Array.from({ length: 20 }, (_, index) => daily(index)));
  expect(triggers.length).toBeLessThanOrEqual(MOST_TRIGGERS);
  expect(triggers.length % 7).toBe(0);
  expect(triggers).toHaveLength(56);
});

it.each([
  ['08:05', { hour: 8, minute: 5 }],
  ['23:59:00', { hour: 23, minute: 59 }],
  ['24:00', null],
  ['8:05', null],
  ['', null],
])('%j', (time, expected) => {
  expect(timeOf(time)).toEqual(expected);
});

it('writes the time of the phone', () => {
  expect(toTime(new Date(2026, 10, 30, 8, 5))).toBe('08:05');
});

it.each([
  ['Kreatyna', [1], true],
  ['  ', [1], false],
  ['Kreatyna', [], false],
] as const)('%j on %j can be added: %s', (title, weekdays, expected) => {
  expect(canAdd({ title, weekdays })).toBe(expected);
});
