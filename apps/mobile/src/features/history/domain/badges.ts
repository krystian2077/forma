import type { LocalDate } from '@/core/domain/LocalDate';

export const BADGE_KINDS = [
  'start',
  'workouts',
  'tons',
  'months',
  'record',
  'repsRecord',
  'fullWeek',
  'weeks',
  'levelUp',
  'balance',
] as const;

export type BadgeKind = (typeof BADGE_KINDS)[number];

/** The steps of a badge that has them. */
export const BADGE_LEVELS: Partial<Record<BadgeKind, readonly number[]>> = {
  workouts: [10, 25, 50, 100, 250],
  tons: [1, 10, 50, 100],
  months: [1, 3, 12],
  weeks: [2, 4, 8, 12],
};

export interface Badge {
  readonly kind: BadgeKind;
  readonly level: number | null;
  /** The same on every phone, so that a badge earned twice is one badge. */
  readonly key: string;
}

export interface BadgeInput {
  readonly date: LocalDate;
  readonly firstDate: LocalDate;
  readonly workouts: number;
  readonly grams: number;
  readonly hasWeightRecord: boolean;
  readonly hasRepsRecord: boolean;
  readonly isWeekFull: boolean;
  readonly hadFullWeek: (monday: LocalDate) => boolean;
  /** "3 × 12" last time, more weight today. */
  readonly hasLeveledUp: boolean;
  readonly isBalanced: boolean;
}

const GRAMS_PER_TON = 1_000_000;
const WEEK = 7;

export const fullWeekKey = (monday: LocalDate): string => `fullWeek:${monday.toString()}`;

const levelsOf = (kind: BadgeKind): readonly number[] => BADGE_LEVELS[kind] ?? [];

function reached(kind: BadgeKind, isReached: (level: number) => boolean): Badge[] {
  return levelsOf(kind)
    .filter(isReached)
    .map((level) => ({ kind, level, key: `${kind}:${level}` }));
}

const once = (kind: BadgeKind, isEarned: boolean, key: string = kind): Badge[] =>
  isEarned ? [{ kind, level: null, key }] : [];

/** Full weeks in a row, this one included. */
function streakOf({ date, isWeekFull, hadFullWeek }: BadgeInput): number {
  if (!isWeekFull) return 0;
  const longest = Math.max(...levelsOf('weeks'));
  let weeks = 1;
  while (weeks < longest && hadFullWeek(date.startOfWeek().plusDays(-weeks * WEEK))) weeks += 1;
  return weeks;
}

/** Every badge that a person has reason to own after this workout (docs/09 §10). */
export function badgesFor(input: BadgeInput): readonly Badge[] {
  const { date, firstDate, workouts, grams } = input;
  const streak = streakOf(input);
  return [
    ...once('start', true),
    ...reached('workouts', (level) => workouts >= level),
    ...reached('tons', (level) => grams >= level * GRAMS_PER_TON),
    ...reached('months', (level) => !date.isBefore(firstDate.plusMonths(level))),
    ...once('record', input.hasWeightRecord),
    ...once('repsRecord', input.hasRepsRecord),
    ...once('fullWeek', input.isWeekFull, fullWeekKey(date.startOfWeek())),
    ...reached('weeks', (level) => streak >= level),
    ...once('levelUp', input.hasLeveledUp),
    ...once('balance', input.isBalanced),
  ];
}
