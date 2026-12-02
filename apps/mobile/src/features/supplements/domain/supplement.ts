import type { IsoWeekday, LocalDate } from '@/core/domain/LocalDate';

export const UNITS = ['g', 'mg', 'IU', 'caps'] as const;
export type Unit = (typeof UNITS)[number];
/** In the order of a day. */
export const TIMES = ['morning', 'pre', 'lunch', 'post', 'evening'] as const;
export type When = (typeof TIMES)[number];
export const DAYS = ['daily', 'training', 'weekdays'] as const;
export type Days = (typeof DAYS)[number];

/** What a person fills in. */
export interface SupplementForm {
  readonly name: string;
  readonly abbr: string;
  readonly color: string;
  /** Thousandths: 2,5 g is 2500. */
  readonly dose: number;
  readonly unit: Unit;
  readonly when: When;
  /** "08:00"; null without a moment of its own. */
  readonly time: string | null;
  readonly days: Days;
  readonly weekdays: readonly IsoWeekday[];
  readonly hasReminder: boolean;
  /** Null when nobody counts. */
  readonly left: number | null;
  readonly note: string;
}

export interface Supplement extends SupplementForm {
  readonly id: string;
  /** The day it was added: before that there was nothing to take. */
  readonly since: string;
}

export interface Taken {
  readonly supplementId: string;
  /** The day as the person saw it. */
  readonly date: string;
  readonly at: number;
}

/** When a notification may come; before and after a workout there is no such moment. */
const USUAL: Readonly<Record<When, string | null>> = {
  morning: '08:00',
  lunch: '13:00',
  evening: '21:00',
  pre: null,
  post: null,
};

export const usualTime = (when: When): string | null => USUAL[when];

export function isDue(
  { days, weekdays }: Pick<Supplement, 'days' | 'weekdays'>,
  weekday: IsoWeekday,
  training: readonly IsoWeekday[],
): boolean {
  if (days === 'daily') return true;
  return (days === 'training' ? training : weekdays).includes(weekday);
}

export interface Day {
  readonly date: LocalDate;
  /** Days of the plan. */
  readonly training: readonly IsoWeekday[];
  readonly taken: readonly Taken[];
}

const isTaken = ({ taken, date }: Pick<Day, 'taken' | 'date'>, id: string): boolean =>
  taken.some((one) => one.supplementId === id && one.date === date.toString());

export interface Group {
  readonly when: When;
  readonly items: readonly { readonly supplement: Supplement; readonly at: number | null }[];
}

/** What to take today, from the morning to the evening. */
export function groupsOf(supplements: readonly Supplement[], day: Day): readonly Group[] {
  const due = supplements.filter((one) => isDue(one, day.date.isoWeekday, day.training));
  return TIMES.map((when) => ({
    when,
    items: due
      .filter((one) => one.when === when)
      .map((supplement) => ({
        supplement,
        at:
          day.taken.find(
            ({ supplementId, date }) =>
              supplementId === supplement.id && date === day.date.toString(),
          )?.at ?? null,
      })),
  })).filter(({ items }) => items.length > 0);
}

/** Longer ones nobody counts. */
const LONGEST = 1000;

/** Days in a row it was due and taken. Today only adds: until midnight there is still time. */
export function streakOf(supplement: Supplement, { date, training, taken }: Day): number {
  let count = isTaken({ taken, date }, supplement.id) ? 1 : 0;
  for (let back = 1; back < LONGEST; back += 1) {
    const day = date.plusDays(-back);
    if (!isDue(supplement, day.isoWeekday, training)) continue;
    if (!isTaken({ taken, date: day }, supplement.id)) break;
    count += 1;
  }
  return count;
}

/** How many were due and how many taken in the last days, the oldest first. */
export function lastDays(supplements: readonly Supplement[], day: Day, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const date = day.date.plusDays(index + 1 - count);
    const due = supplements.filter(
      (one) => one.since <= date.toString() && isDue(one, date.isoWeekday, day.training),
    );
    const taken = due.filter(({ id }) => isTaken({ taken: day.taken, date }, id)).length;
    return { date, due: due.length, taken };
  });
}

/** When the package is empty; null when nobody counts, or it will last for ages. */
export function endOf(supplement: Supplement, { date, training, taken }: Day): LocalDate | null {
  const { left, id } = supplement;
  if (left === null) return null;
  if (left <= 0) return date;
  let rest = left;
  // What was taken today is already out of the package.
  for (let ahead = isTaken({ taken, date }, id) ? 1 : 0; ahead < LONGEST; ahead += 1) {
    const day = date.plusDays(ahead);
    if (!isDue(supplement, day.isoWeekday, training)) continue;
    if (rest <= 1) return day;
    rest -= 1;
  }
  return null;
}

const EVERY: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];

/** On which days a notification comes. */
export const reminderDays = (
  supplement: Pick<Supplement, 'days' | 'weekdays'>,
  training: readonly IsoWeekday[],
): readonly IsoWeekday[] => EVERY.filter((weekday) => isDue(supplement, weekday, training));

/** A name, a dose, and a day to take it on. */
export const isComplete = ({ name, dose, days, weekdays }: SupplementForm): boolean =>
  name.trim() !== '' && dose > 0 && (days !== 'weekdays' || weekdays.length > 0);

/** Whole signs: half of an emoji is nothing the server would take. */
const letters = (word: string, count: number): string => [...word].slice(0, count).join('');

/** "Witamina D" is "D", "Omega-3" is "O3", "Kreatyna" is "Kr". */
export function abbrOf(name: string): string {
  const words = name
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  const [first = '', second] = words;
  if (!second) return letters(first, 2);
  return /^(witamina|vitamin)$/i.test(first)
    ? letters(second, 3)
    : `${letters(first, 1)}${letters(second, 1)}`;
}

/** "24 z 28 dni": of the days it was due lately, on how many it was taken. Nothing to lose in a day. */
export function takenOf(
  supplement: Supplement,
  day: Day,
  count = 28,
): { taken: number; due: number } {
  const days = lastDays([supplement], day, count);
  return {
    taken: days.filter((one) => one.taken > 0).length,
    due: days.filter((one) => one.due > 0).length,
  };
}

/** A day not long ago may be ticked afterwards; older ones stay as they were. */
export const BACKFILL_DAYS = 7;
export const canBackfill = (date: LocalDate, today: LocalDate): boolean => {
  const ago = date.daysUntil(today);
  return ago >= 0 && ago < BACKFILL_DAYS;
};
