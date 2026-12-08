import type { LocalDate } from '@/core/domain/LocalDate';

import type { FinishedSession, Overview, PlannedDay } from './overview';

/** The one line under Today: the only place of the main screen that changes by itself. */
export type DayLine =
  | { readonly kind: 'recovery'; readonly percent: number }
  | { readonly kind: 'lighterWeek' }
  | { readonly kind: 'message'; readonly text: string; readonly daysAgo: number }
  | { readonly kind: 'weight' }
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
  /** Half of the sets this week, because the person accepted it. */
  readonly isLighterWeek?: boolean;
  /** Notes are a module: without it what was written stays where it was. */
  readonly hasNotes?: boolean;
  /** Asked for a morning weight and has none today. */
  readonly isUnweighed?: boolean;
}

const EVENING = 19;
const MORNING = [4, 11] as const;
const FIRST = 3;

function tomorrowOf({ overview, today, hour }: LineFacts): PlannedDay | null {
  if (hour < EVENING || (overview.today && !overview.today.isDone)) return null;
  const tomorrow = today.plusDays(1).isoWeekday;
  return overview.upcoming.find(({ weekday }) => weekday === tomorrow)?.day ?? null;
}

/** The note of the last time this day was done: a word from the person to themselves. */
function messageOf({ overview, sessions, today, hasNotes }: LineFacts): DayLine | null {
  const day = overview.today;
  if (!hasNotes || !day || day.isDone) return null;
  const last = sessions
    .filter(({ planDayId }) => planDayId === day.day.id)
    .sort((a, b) => a.date.daysUntil(b.date))
    .at(0);
  const text = last?.note?.trim();
  return last && text
    ? { kind: 'message', text, daysAgo: Math.max(0, last.date.daysUntil(today)) }
    : null;
}

function lastOf({ sessions, days, today }: LineFacts): DayLine {
  const last = [...sessions].sort((a, b) => a.date.daysUntil(b.date)).at(0);
  if (!last) return { kind: 'calm' };
  const name = days.find(({ id }) => id === last.planDayId)?.name ?? null;
  return { kind: 'last', name, daysAgo: Math.max(0, last.date.daysUntil(today)) };
}

/** The mode of the app (R-143), on a day with a workout still to do. */
function modeOf({ overview, recovery, isLighterWeek }: LineFacts): DayLine | null {
  if (overview.today === null || overview.today.isDone) return null;
  if (recovery !== null) return { kind: 'recovery', percent: recovery };
  return isLighterWeek ? { kind: 'lighterWeek' } : null;
}

/** Docs/22 §5, in the order of importance; the first that has something to say speaks. */
export function dayLineOf(facts: LineFacts): DayLine {
  const { sessions } = facts;
  const mode = modeOf(facts);
  if (mode) return mode;
  const [from, to] = MORNING;
  if (facts.isUnweighed && facts.hour >= from && facts.hour < to) return { kind: 'weight' };
  const message = messageOf(facts);
  if (message) return message;
  const tomorrow = tomorrowOf(facts);
  if (tomorrow) return { kind: 'tomorrow', day: tomorrow };
  if (sessions.length < FIRST) return { kind: 'first', count: sessions.length as 0 | 1 | 2 };
  return lastOf(facts);
}
