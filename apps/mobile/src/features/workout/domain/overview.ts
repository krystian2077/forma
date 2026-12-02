import type { IsoWeekday, LocalDate } from '@/core/domain/LocalDate';

import { missedIn, shifted, type Missed, type Shift } from './shift';

/** Instead of a name the library does not know, or not yet. */
export const UNKNOWN_EXERCISE = '–';

export interface PlannedDay {
  readonly id: string;
  readonly name: string;
  /** One training may be done on several days of the week (docs/07). */
  readonly weekdays: readonly IsoWeekday[];
  readonly position: number;
  /** Names, in the order of the plan. */
  readonly exercises: readonly string[];
  readonly sets: number;
  /** Since when the plan is used; what was before it nobody missed. */
  readonly since?: string | null;
}

export interface FinishedSession {
  readonly planDayId: string | null;
  readonly date: LocalDate;
  /** What the person wrote down after it, for the next time. */
  readonly note?: string | null;
}

interface Tile {
  readonly weekday: IsoWeekday;
  readonly day: PlannedDay;
}

export interface WeekTile extends Tile {
  readonly state: 'done' | 'today' | 'open';
}

export interface Choice {
  /** Null for a training that has no day of the week. */
  readonly weekday: IsoWeekday | null;
  readonly day: PlannedDay;
  readonly isToday: boolean;
  /** Null before the first time. */
  readonly daysAgo: number | null;
}

export interface Today {
  readonly day: PlannedDay;
  readonly isDone: boolean;
  /** A plan without days of the week: the training done least recently is next. */
  readonly isNext?: boolean;
  readonly daysAgo: number | null;
}

export interface Overview {
  readonly today: Today | null;
  readonly week: readonly WeekTile[];
  readonly doneCount: number;
  readonly upcoming: readonly Tile[];
  readonly choices: readonly Choice[];
  /** Asked about in one line; null when there is nothing to ask. */
  readonly missed: Missed<PlannedDay> | null;
  /** What a shifted week has no day for any more. */
  readonly dropped: readonly PlannedDay[];
}

interface OverviewInput {
  readonly today: LocalDate;
  readonly days: readonly PlannedDay[];
  readonly sessions: readonly FinishedSession[];
  readonly shift?: Shift | null;
}

const DAYS_IN_WEEK = 7;
const UPCOMING = 3;

const tilesOf = (days: readonly PlannedDay[]): Tile[] =>
  days
    .flatMap((day) => day.weekdays.map((weekday) => ({ weekday, day })))
    .sort((a, b) => a.weekday - b.weekday || a.day.position - b.day.position);

/** A change of the time zone may put a session into the future: that is today. */
function daysAgoOf(day: PlannedDay, { today, sessions }: OverviewInput): number | null {
  const ages = sessions
    .filter(({ planDayId }) => planDayId === day.id)
    .map(({ date }) => Math.max(0, date.daysUntil(today)));
  return ages.length > 0 ? Math.min(...ages) : null;
}

/**
 * Each training of the week fills one tile: the one of its own day, otherwise the first open one
 * of the same training.
 */
function doneTiles(tiles: readonly Tile[], { today, sessions }: OverviewInput): Set<Tile> {
  const monday = today.startOfWeek();
  const thisWeek = sessions.filter(({ date }) => monday.equals(date.startOfWeek()));
  const done = new Set<Tile>();
  const take = (session: FinishedSession, fits: (tile: Tile) => boolean): boolean => {
    const tile = tiles.find(
      (one) => one.day.id === session.planDayId && !done.has(one) && fits(one),
    );
    if (tile) done.add(tile);
    return tile !== undefined;
  };
  const elsewhere = thisWeek.filter(
    (session) => !take(session, ({ weekday }) => weekday === session.date.isoWeekday),
  );
  elsewhere.forEach((session) => take(session, () => true));
  return done;
}

function stateOf(tile: Tile, done: ReadonlySet<Tile>, today: LocalDate): WeekTile['state'] {
  if (done.has(tile)) return 'done';
  return tile.weekday === today.isoWeekday ? 'today' : 'open';
}

/** Never done comes first, then the longest ago, then the order of the plan. */
function nextOf(days: readonly PlannedDay[], input: OverviewInput): Today | null {
  const age = (day: PlannedDay) => daysAgoOf(day, input) ?? Number.POSITIVE_INFINITY;
  const [day] = [...days].sort((a, b) => age(b) - age(a) || a.position - b.position);
  return day ? { day, isDone: false, isNext: true, daysAgo: daysAgoOf(day, input) } : null;
}

function todayOf(week: readonly WeekTile[], input: OverviewInput): Today | null {
  if (week.length === 0) return nextOf(input.days, input);
  const planned = week.filter(({ weekday }) => weekday === input.today.isoWeekday);
  const tile = planned.find(({ state }) => state !== 'done') ?? planned[0];
  if (!tile) return null;
  return {
    day: tile.day,
    isDone: tile.state === 'done',
    daysAgo: daysAgoOf(tile.day, input),
  };
}

/** Each training once: later in this week, shifted if it is, and otherwise in the next one. */
function upcomingOf(
  tiles: readonly Tile[],
  shift: Shift | null,
  today: LocalDate,
): readonly Tile[] {
  return tiles
    .map((tile) => {
      const [later] = shifted([tile], shift).tiles;
      return later && later.weekday > today.isoWeekday
        ? { tile: later, inDays: later.weekday }
        : { tile, inDays: tile.weekday + DAYS_IN_WEEK };
    })
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, UPCOMING)
    .map(({ tile }) => tile);
}

/** Everything the main screen and the choice of a training show. */
export function overviewOf(input: OverviewInput): Overview {
  const { today, days } = input;
  const isOfPlan = ({ weekday }: { readonly weekday: number }) =>
    (days[0]?.since ?? '') <
    today
      .startOfWeek()
      .plusDays(weekday - 1)
      .toString();
  // An answer about another plan says nothing about this one.
  const given = input.shift ?? null;
  const shift = given && isOfPlan({ weekday: given.from }) ? given : null;
  const { tiles, dropped } = shifted(tilesOf(days), shift);
  const done = doneTiles(tiles, input);
  const week = tiles.map((tile) => ({ ...tile, state: stateOf(tile, done, today) }));
  const unscheduled = days.filter(({ weekdays }) => weekdays.length === 0);
  const choose = (day: PlannedDay, weekday: IsoWeekday | null): Choice => ({
    day,
    weekday,
    isToday: weekday === today.isoWeekday,
    daysAgo: daysAgoOf(day, input),
  });
  return {
    today: todayOf(week, input),
    week,
    doneCount: done.size,
    upcoming: upcomingOf(tilesOf(days), shift, today),
    missed: missedIn(week.filter(isOfPlan), today, shift),
    dropped,
    choices: [
      ...tiles.map(({ day, weekday }) => choose(day, weekday)),
      ...unscheduled.map((day) => choose(day, null)),
    ],
  };
}
