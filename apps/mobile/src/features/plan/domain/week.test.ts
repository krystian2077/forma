import type { IsoWeekday } from '@/core/domain/LocalDate';

import type { PlanDay } from './planDay';
import { moveInWeek, placesInWeek } from './week';

const day = (id: string, ...weekdays: IsoWeekday[]): PlanDay => ({
  id,
  name: id,
  weekdays,
  items: [],
});
const DAYS = [day('a', 1, 3), day('b', 2), day('c', 5), day('d')];
const told = (days: readonly PlanDay[]) =>
  days.map(({ id, weekdays }) => `${id} ${weekdays.join('')}`).join(', ');

it('places every training on each of its days', () => {
  expect(placesInWeek(DAYS).map(({ weekday, day: { id } }) => `${weekday}${id}`)).toEqual([
    '1a',
    '2b',
    '3a',
    '5c',
  ]);
});

it.each([
  ['to a free day', 'b', 2, 4, 'b 4'],
  ['of two days only one moves', 'a', 1, 7, 'a 37'],
  ['to a taken day they change places', 'b', 2, 5, 'b 5, c 2'],
  ['to the day of one done twice', 'b', 2, 3, 'b 3, a 12'],
  ['to where it is', 'b', 2, 2, ''],
  ['to its own other day', 'a', 1, 3, ''],
  ['from a day it does not have', 'b', 1, 4, ''],
  ['of nobody', 'x', 1, 4, ''],
] as const)('a training moved %s', (...[, id, from, to, expected]) => {
  expect(told(moveInWeek(DAYS, { id, from }, to))).toBe(expected);
});

it('a day never has the same training twice', () => {
  const days = [day('a', 1), day('b', 1, 4)];
  expect(told(moveInWeek(days, { id: 'a', from: 1 }, 4))).toBe('a 4');
});
