import type { IsoWeekday, LocalDate } from '@/core/domain/LocalDate';

/** This week only: everything from a day on happens later. */
export interface Shift {
  readonly from: number;
  /** Zero: the person would rather leave the week as it is. */
  readonly by: number;
}

interface Tile<Day> {
  readonly weekday: IsoWeekday;
  readonly day: Day;
}

const SUNDAY = 7;
/** Older ones nobody makes up for. */
const LOOKS_BACK = 2;

export const shiftText = (today: LocalDate, { from, by }: Shift): string =>
  `${today.startOfWeek().toString()}:${from}:${by}`;

/** Null when it was about another week. */
export function parseShift(text: string, today: LocalDate): Shift | null {
  const [monday, from, by] = text.split(':');
  if (monday !== today.startOfWeek().toString()) return null;
  return { from: Number(from), by: Number(by) };
}

/** What no longer fits into the week falls out of it. */
export function shifted<Day>(
  tiles: readonly Tile<Day>[],
  shift: Shift | null,
): { readonly tiles: readonly Tile<Day>[]; readonly dropped: readonly Day[] } {
  if (!shift || shift.by === 0) return { tiles, dropped: [] };
  const moved = tiles.map(({ weekday, day }) => ({
    day,
    weekday: weekday >= shift.from ? weekday + shift.by : weekday,
  }));
  return {
    tiles: moved.filter(({ weekday }) => weekday <= SUNDAY) as readonly Tile<Day>[],
    dropped: moved.filter(({ weekday }) => weekday > SUNDAY).map(({ day }) => day),
  };
}

interface Seen<Day> extends Tile<Day> {
  readonly state: 'done' | 'today' | 'open';
}

export interface Missed<Day> extends Tile<Day> {
  /** How many days later it would be done. */
  readonly by: number;
}

/**
 * The last training of the plan that did not happen, yesterday or the day before. Null when today
 * is done already, or when the person has answered in this week.
 */
export function missedIn<Day>(
  week: readonly Seen<Day>[],
  today: LocalDate,
  shift: Shift | null,
): Missed<Day> | null {
  const { isoWeekday } = today;
  if (shift || week.some(({ weekday, state }) => weekday === isoWeekday && state === 'done')) {
    return null;
  }
  const missed = week.filter(
    ({ weekday, state }) =>
      state === 'open' && weekday < isoWeekday && isoWeekday - weekday <= LOOKS_BACK,
  );
  const last = missed.at(-1);
  return last ? { weekday: last.weekday, day: last.day, by: isoWeekday - last.weekday } : null;
}
