import type { LocalDate } from '@/core/domain/LocalDate';

import type { SetValues, SideValues } from './setDraft';

export const PERCENTS = [0, 10, 15, 20] as const;

const SHORTEST = 14;

/** Longer breaks first: how many days, and how much lighter (docs/09 §6.5). */
const BREAKS = [
  [56, 35],
  [28, 25],
  [SHORTEST, 15],
] as const;

export interface Recovery {
  readonly days: number;
  /** Zero: the person would rather have the weights as they were. */
  readonly percent: number;
}

interface RecoveryInput {
  readonly today: LocalDate;
  readonly sessions: readonly { readonly date: LocalDate }[];
  /** What the person chose for this break, as it is stored. */
  readonly chosen: string;
}

const lastOf = (sessions: RecoveryInput['sessions']): LocalDate | null =>
  sessions.reduce<LocalDate | null>(
    (last, { date }) => (last && last.daysUntil(date) <= 0 ? last : date),
    null,
  );

/** The choice belongs to one break: to the last workout before it. */
function percentFor(days: number, last: LocalDate, chosen: string): number {
  const [date, percent] = chosen.split(':');
  if (date === last.toString()) return Number(percent);
  return BREAKS.find(([from]) => days >= from)?.[1] ?? 0;
}

/** Null when there was no break. */
export function recoveryOf({ today, sessions, chosen }: RecoveryInput): Recovery | null {
  const last = lastOf(sessions);
  const days = last ? last.daysUntil(today) : 0;
  if (!last || days < SHORTEST) return null;
  return { days, percent: percentFor(days, last, chosen) };
}

/** What the choice for the present break looks like when stored. */
export function choiceFor({ sessions }: Pick<RecoveryInput, 'sessions'>, percent: number): string {
  const last = lastOf(sessions);
  return last ? `${last.toString()}:${percent}` : '';
}

const STEP = 2_500;
const SMALL_STEP = 500;
const SMALL = 10_000;

/** Down to what a machine or a pair of dumbbells can be set to; never to nothing. */
export function lighter(grams: number, percent: number): number {
  const target = (grams * (100 - percent)) / 100;
  const step = target < SMALL ? SMALL_STEP : STEP;
  return Math.max(Math.min(step, grams), Math.floor(target / step) * step);
}

const lighterSide = (side: SideValues, percent: number): SideValues =>
  side.grams === null || side.load === 'band'
    ? side
    : { ...side, grams: lighter(side.grams, percent) };

/** A band helps, so it is not taken away; what has no weight stays as it was. */
export const lighterValues = (values: SetValues, percent: number): SetValues =>
  percent === 0
    ? values
    : Object.fromEntries(
        Object.entries(values).map(([side, one]) => [side, lighterSide(one, percent)]),
      );
