import type { IsoWeekday } from '@/core/domain/LocalDate';

import type { PlanDay } from './planDay';

export interface Place {
  readonly weekday: IsoWeekday;
  readonly day: PlanDay;
}

/** Every training in the place it has in the week. */
export const placesInWeek = (days: readonly PlanDay[]): readonly Place[] =>
  days
    .flatMap((day) => day.weekdays.map((weekday) => ({ weekday, day })))
    .sort((a, b) => a.weekday - b.weekday);

const moved = (day: PlanDay, from: IsoWeekday, to: IsoWeekday): PlanDay => ({
  ...day,
  weekdays: [...new Set(day.weekdays.map((one) => (one === from ? to : one)))].sort(
    (a, b) => a - b,
  ),
});

/**
 * A training moves to another day of the week. One that stands there already takes the place left
 * behind, so a free day stays free. Gives back only what changed.
 */
export function moveInWeek(
  days: readonly PlanDay[],
  place: { readonly id: string; readonly from: IsoWeekday },
  to: IsoWeekday,
): readonly PlanDay[] {
  const { id, from } = place;
  const day = days.find((one) => one.id === id);
  if (!day || from === to || !day.weekdays.includes(from)) return [];
  // The same training on both days: nothing could be told apart afterwards.
  if (day.weekdays.includes(to)) return [];
  const there = days.filter(({ weekdays }) => weekdays.includes(to));
  const back = there
    .filter(({ weekdays }) => !weekdays.includes(from))
    .map((other) => moved(other, to, from));
  return [moved(day, from, to), ...back];
}
