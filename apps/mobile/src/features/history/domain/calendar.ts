import { LocalDate } from '@/core/domain/LocalDate';

import type { Point } from './records';

const WEEK = 7;

export interface Month {
  readonly year: number;
  readonly month: number;
}

export const monthOf = ({ year, month }: LocalDate): Month => ({ year, month });

export const isSameMonth = (a: Month, b: Month): boolean =>
  a.year === b.year && a.month === b.month;

export function shiftMonth({ year, month }: Month, by: number): Month {
  const index = year * 12 + (month - 1) + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

const pad = (value: number): string => String(value).padStart(2, '0');

export function firstDay({ year, month }: Month): LocalDate {
  const date = LocalDate.parse(`${year}-${pad(month)}-01`);
  if (!date.ok) throw new Error(`Not a month: ${year}-${month}`);
  return date.value;
}

/** Weeks from Monday to Sunday; null outside of the month. */
export function weeksOf(month: Month): readonly (readonly (LocalDate | null)[])[] {
  const first = firstDay(month);
  const days = first.daysUntil(firstDay(shiftMonth(month, 1)));
  const before = first.isoWeekday - 1;
  const rows = Math.ceil((before + days) / WEEK);
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: WEEK }, (_unused, column) => {
      const index = row * WEEK + column - before;
      return index >= 0 && index < days ? first.plusDays(index) : null;
    }),
  );
}

export type Measure = 'weight' | 'reps';

export interface Progress {
  readonly values: readonly number[];
  readonly last: number;
  readonly change: number;
  /** The day the change is counted from. */
  readonly since: string;
  readonly dates: readonly string[];
}

/** More points than this are a line nobody can read. */
const LONGEST = 24;

const valueOf = (point: Point, measure: Measure): number =>
  measure === 'weight' ? point.grams : point.mostReps;

/** What the chart of one exercise shows. Null before there is a line to draw. */
export function progressOf(points: readonly Point[], measure: Measure): Progress | null {
  const shown = points.slice(-LONGEST);
  const [first] = shown;
  const last = shown.at(-1);
  if (!first || !last || shown.length < 2) return null;
  return {
    values: shown.map((point) => valueOf(point, measure)),
    last: valueOf(last, measure),
    change: valueOf(last, measure) - valueOf(first, measure),
    since: first.date,
    dates: shown.map(({ date }) => date),
  };
}

/** At most `count` of them, evenly spread, the first and the last included. */
export function spread<Item>(items: readonly Item[], count: number): readonly Item[] {
  if (items.length <= count) return items;
  const step = (items.length - 1) / (count - 1);
  return Array.from({ length: count }, (_, index) => items[Math.round(index * step)]).flatMap(
    (item) => (item === undefined ? [] : [item]),
  );
}
