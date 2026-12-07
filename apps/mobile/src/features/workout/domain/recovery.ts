import type { LocalDate } from '@/core/domain/LocalDate';
import { stepFor } from '@/core/domain/weightStep';

import type { SetValues, SideValues } from './setDraft';

export const PERCENTS = [0, 10, 15, 20] as const;

const SHORTEST = 14;

/** Longer breaks first: how many days, and how much lighter (docs/09 §6.5). */
const BREAKS = [
  [56, 35],
  [28, 25],
  [SHORTEST, 15],
] as const;

/** How long after the first workout the weights stay lighter. */
const RETURN_DAYS = 7;

export interface Recovery {
  readonly days: number;
  /** Zero: the person would rather have the weights as they were. */
  readonly percent: number;
  /** The last workout before the break. */
  readonly last: LocalDate;
  /** The first one after it; null until then. */
  readonly back: LocalDate | null;
}

interface RecoveryInput {
  readonly today: LocalDate;
  readonly sessions: readonly { readonly date: LocalDate }[];
  /** What the person chose for this break, as it is stored. */
  readonly chosen: string;
}

interface Break {
  readonly last: LocalDate;
  readonly back: LocalDate | null;
  readonly days: number;
}

/** The break the person is in, or has just come back from. */
function breakOf({ today, sessions }: Omit<RecoveryInput, 'chosen'>): Break | null {
  const past = sessions
    .map(({ date }) => date)
    .filter((date) => date.daysUntil(today) >= 0)
    .sort((a, b) => b.daysUntil(a));
  const breaks = past.flatMap((last, index): Break[] => {
    const back = past[index + 1] ?? null;
    const days = last.daysUntil(back ?? today);
    const isOver = back !== null && back.daysUntil(today) >= RETURN_DAYS;
    return days < SHORTEST || isOver ? [] : [{ last, back, days }];
  });
  return breaks.at(-1) ?? null;
}

/** The choice belongs to one break: to the last workout before it. */
function percentFor({ days, last }: Break, chosen: string): number {
  const [date, percent] = chosen.split(':');
  if (date === last.toString()) return Number(percent);
  return BREAKS.find(([from]) => days >= from)?.[1] ?? 0;
}

/** Null when there was no break, or it is long over. */
export function recoveryOf(input: RecoveryInput): Recovery | null {
  const found = breakOf(input);
  return found && { ...found, percent: percentFor(found, input.chosen) };
}

/** An exercise done since has its lighter weight already; it must not become lighter twice. */
export const lighterFor = ({ last, percent }: Recovery, done: LocalDate | null): number =>
  done !== null && last.daysUntil(done) > 0 ? 0 : percent;

/** What the choice for a break looks like when stored. */
export const choiceFor = ({ last }: Pick<Recovery, 'last'>, percent: number): string =>
  `${last.toString()}:${percent}`;

/** Down to what the equipment can be set to (a pair of dumbbells, a stack); never to nothing. */
export function lighter(grams: number, percent: number, equipment: string): number {
  const target = (grams * (100 - percent)) / 100;
  const step = stepFor(equipment, target);
  return Math.max(Math.min(step, grams), Math.floor(target / step) * step);
}

const lighterSide = (side: SideValues, percent: number, equipment: string): SideValues =>
  side.grams === null || side.load === 'band'
    ? side
    : { ...side, grams: lighter(side.grams, percent, equipment) };

/** A band helps, so it is not taken away; what has no weight stays as it was. */
export const lighterValues = (values: SetValues, percent: number, equipment: string): SetValues =>
  percent === 0
    ? values
    : Object.fromEntries(
        Object.entries(values).map(([side, one]) => [side, lighterSide(one, percent, equipment)]),
      );
