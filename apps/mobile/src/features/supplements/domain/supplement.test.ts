import { LocalDate, type IsoWeekday } from '@/core/domain/LocalDate';

import {
  abbrOf,
  endOf,
  groupsOf,
  isComplete,
  isDue,
  lastDays,
  reminderDays,
  streakOf,
  takenOf,
  canBackfill,
  usualTime,
  type Day,
  type Supplement,
} from './supplement';

const date = (text: string): LocalDate => {
  const parsed = LocalDate.parse(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
};
/** A Monday. */
const TODAY = date('2026-11-30');
const supplement = (changes: Partial<Supplement> = {}): Supplement => ({
  id: 'cr',
  since: '2026-01-01',
  name: 'Kreatyna',
  abbr: 'Cr',
  color: 'blue',
  dose: 5000,
  unit: 'g',
  when: 'morning',
  time: '08:00',
  days: 'daily',
  weekdays: [],
  hasReminder: false,
  left: null,
  note: '',
  ...changes,
});
/** Taken that many days ago. */
const day = (...daysAgo: number[]): Day => ({
  date: TODAY,
  training: [1, 3],
  taken: daysAgo.map((ago) => ({
    supplementId: 'cr',
    date: TODAY.plusDays(-ago).toString(),
    at: 1000 + ago,
  })),
});

describe('a day to take it on', () => {
  it.each([
    ['daily', [], [1, 2, 3, 4, 5, 6, 7]],
    ['training', [], [1, 3]],
    ['weekdays', [2, 6], [2, 6]],
    ['weekdays', [], []],
  ] as const)('%s %j', (days, weekdays, expected) => {
    expect(reminderDays({ days, weekdays }, [1, 3])).toEqual(expected);
    const due = [1, 2, 3, 4, 5, 6, 7].filter((one) =>
      isDue({ days, weekdays }, one as IsoWeekday, [1, 3]),
    );
    expect(due).toEqual(expected);
  });
});

it('today goes from the morning to the evening, and knows what was taken when', () => {
  const all = [
    supplement({ id: 'mg', when: 'evening' }),
    supplement({ id: 'cr' }),
    supplement({ id: 'pre', when: 'pre' }),
    supplement({ id: 'tuesday', days: 'weekdays', weekdays: [2] }),
    supplement({ id: 'zn', when: 'evening' }),
  ];
  const groups = groupsOf(all, day(0, 1));
  expect(
    groups.map(
      ({ when, items }) =>
        `${when}: ${items.map(({ supplement: { id }, at }) => `${id} ${at}`).join(', ')}`,
    ),
  ).toEqual(['morning: cr 1000', 'pre: pre null', 'evening: mg null, zn null']);
});

describe('days in a row', () => {
  it.each([
    [[], 0],
    [[0], 1],
    [[1], 1],
    [[0, 1, 2], 3],
    [[1, 2], 2],
    [[0, 2], 1],
    [[2], 0],
  ])('taken %j days ago make %s', (ago, expected) => {
    expect(streakOf(supplement(), day(...ago))).toBe(expected);
  });

  it('only the days it was due count', () => {
    // Monday, the Wednesday and the Monday before.
    expect(streakOf(supplement({ days: 'training' }), day(0, 5, 7))).toBe(3);
    expect(streakOf(supplement({ days: 'training' }), day(0, 7))).toBe(1);
  });

  it('never due is never in a row', () => {
    expect(streakOf(supplement({ days: 'weekdays', weekdays: [] }), day())).toBe(0);
  });
});

describe('the end of a package', () => {
  it.each([
    [null, [], null],
    [1, [], '2026-11-30'],
    [2, [], '2026-12-01'],
    [24, [], '2026-12-23'],
    [1, [0], '2026-12-01'],
    [0, [], '2026-11-30'],
    [0, [0], '2026-11-30'],
  ])('%s left, taken %j: %s', (left, ago, expected) => {
    expect(endOf(supplement({ left }), day(...ago))?.toString() ?? null).toBe(expected);
  });

  it('lasts longer when it is not taken every day', () => {
    expect(endOf(supplement({ left: 3, days: 'training' }), day())?.toString()).toBe('2026-12-07');
    expect(endOf(supplement({ left: 3, days: 'weekdays', weekdays: [] }), day())).toBeNull();
    expect(endOf(supplement({ left: 5000 }), day())).toBeNull();
  });
});

it('the last days count what was due and what was taken', () => {
  const all = [
    supplement(),
    supplement({ id: 'mg', days: 'training' }),
    supplement({ id: 'new', since: '2026-11-30' }),
  ];
  const told = lastDays(all, day(0, 1, 3), 4).map(({ date: one, due, taken }) => [
    one.toString().slice(5),
    due,
    taken,
  ]);
  expect(told).toEqual([
    ['11-27', 1, 1],
    ['11-28', 1, 0],
    ['11-29', 1, 1],
    ['11-30', 3, 1],
  ]);
});

it('a moment for a notification there is only outside of workouts', () => {
  expect((['morning', 'lunch', 'evening', 'pre', 'post'] as const).map(usualTime)).toEqual([
    '08:00',
    '13:00',
    '21:00',
    null,
    null,
  ]);
});

it.each([
  [{}, true],
  [{ name: '  ' }, false],
  [{ dose: 0 }, false],
  [{ days: 'weekdays', weekdays: [] }, false],
  [{ days: 'weekdays', weekdays: [1] }, true],
] as const)('%j is complete: %s', (changes, expected) => {
  expect(isComplete(supplement(changes))).toBe(expected);
});

it.each([
  ['Kreatyna', 'Kr'],
  ['Witamina D', 'D'],
  ['Witamina B12', 'B12'],
  ['Omega-3', 'O3'],
  ['B', 'B'],
  ['💊 Kreatyna', '💊K'],
  ['💊', '💊'],
  [' ', ''],
])('%s is %s', (name, abbr) => {
  expect(abbrOf(name)).toBe(abbr);
});

describe('the last four weeks', () => {
  it('count the days it was taken of the days it was due, without a streak to lose', () => {
    const one = supplement({ days: 'daily' });
    const taken = [0, 1, 2, 5].map((ago) => ({
      supplementId: one.id,
      date: TODAY.plusDays(-ago).toString(),
      at: 1,
    }));
    expect(takenOf(one, { date: TODAY, training: [], taken }, 7)).toEqual({ taken: 4, due: 7 });
  });

  it('may be filled in for the last seven days only', () => {
    expect(canBackfill(TODAY, TODAY)).toBe(true);
    expect(canBackfill(TODAY.plusDays(-6), TODAY)).toBe(true);
    expect(canBackfill(TODAY.plusDays(-7), TODAY)).toBe(false);
    expect(canBackfill(TODAY.plusDays(1), TODAY)).toBe(false);
  });
});
