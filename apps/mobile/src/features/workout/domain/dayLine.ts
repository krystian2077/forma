import type { LocalDate } from '@/core/domain/LocalDate';

import type { FinishedSession, Overview, PlannedDay } from './overview';

/** The one line under Today: the only place of the main screen that changes by itself. */
export type DayLine =
  | { readonly kind: 'recovery'; readonly percent: number }
  | { readonly kind: 'tomorrow'; readonly day: PlannedDay }
  | { readonly kind: 'first'; readonly count: 0 | 1 | 2 }
  | { readonly kind: 'last'; readonly name: string | null; readonly daysAgo: number }
  | { readonly kind: 'calm' };

export interface LineFacts {
  readonly overview: Pick<Overview, 'today' | 'upcoming'>;
  readonly sessions: readonly FinishedSession[];
  readonly days: readonly PlannedDay[];
  readonly today: LocalDate;
  /** Read when the screen appeared, not every minute: the line does not change under the eyes. */
  readonly hour: number;
  /** How much lighter after a break; null without one. */
  readonly recovery: number | null;
}

const EVENING = 19;
const FIRST = 3;

function tomorrowOf({ overview, today, hour }: LineFacts): PlannedDay | null {
  if (hour < EVENING || (overview.today && !overview.today.isDone)) return null;
  const tomorrow = today.plusDays(1).isoWeekday;
  return overview.upcoming.find(({ weekday }) => weekday === tomorrow)?.day ?? null;
}

function lastOf({ sessions, days, today }: LineFacts): DayLine {
  const last = [...sessions].sort((a, b) => a.date.daysUntil(b.date)).at(0);
  if (!last) return { kind: 'calm' };
  const name = days.find(({ id }) => id === last.planDayId)?.name ?? null;
  return { kind: 'last', name, daysAgo: Math.max(0, last.date.daysUntil(today)) };
}

/** Docs/22 §5, in the order of importance; the first that has something to say speaks. */
export function dayLineOf(facts: LineFacts): DayLine {
  const { overview, sessions, recovery } = facts;
  const isTrainingDay = overview.today !== null && !overview.today.isDone;
  if (recovery !== null && isTrainingDay) return { kind: 'recovery', percent: recovery };
  const tomorrow = tomorrowOf(facts);
  if (tomorrow) return { kind: 'tomorrow', day: tomorrow };
  if (sessions.length < FIRST) return { kind: 'first', count: sessions.length as 0 | 1 | 2 };
  return lastOf(facts);
}
