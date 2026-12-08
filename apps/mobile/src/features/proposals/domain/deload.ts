import type { LocalDate } from '@/core/domain/LocalDate';

/** One workout of an exercise, as far as a lighter week is concerned. */
interface Done {
  /** Days before today. */
  readonly daysAgo: number;
  readonly max: number;
  readonly grams: number;
  readonly totalReps: number;
}

interface Exercise {
  readonly exerciseId: string;
  readonly sessions: readonly Done[];
}

export interface DeloadFacts {
  readonly items: readonly Exercise[];
  readonly planId: string;
  readonly planDays: number;
  /** Days since the last day of the last lighter week; zero or less while it lasts or waits. */
  readonly sinceLighterWeek: number | null;
}

export interface Deload {
  readonly kind: 'deload';
  readonly key: string;
  /** Exercises weaker than four weeks ago. */
  readonly stalled: number;
  /** Percent fewer repetitions over the last two weeks; zero when they did not fall. */
  readonly drop: number;
}

/** Four weeks of training before anything is said, and four after a lighter week. */
const TRAINING_DAYS = 28;
const HALF = TRAINING_DAYS / 2;
const WEEK = 7;
/** Three exercises at least, and half of those that can be compared (R-184). */
const STALLED = 3;
const SHARE = 0.5;
/** A tenth fewer repetitions, two weeks in a row. */
const FEWER = 0.9;
const PERCENT = 100;

function meanIn(sessions: readonly Done[], from: number, to: number): number | null {
  const maxes = sessions
    .filter(({ daysAgo, max }) => daysAgo >= from && daysAgo < to && max > 0)
    .map(({ max }) => max);
  return maxes.length > 0 ? maxes.reduce((sum, one) => sum + one, 0) / maxes.length : null;
}

/** Less than a day-to-day difference is no fall: a rep more or less, a step of weight. */
const WEAKER = 0.975;

/** The two halves of the last four weeks; null when one of them has no workout with a weight. */
function halves({ sessions }: Pick<Exercise, 'sessions'>) {
  const recent = meanIn(sessions, 0, HALF);
  const before = meanIn(sessions, HALF, TRAINING_DAYS);
  return recent !== null && before !== null ? { recent, before } : null;
}

/**
 * Weaker in the last two weeks than in the two before, on average and by more than a day can
 * differ. "No better" is not enough: flat weeks are normal, and a rule that said so flagged most
 * people who make progress (R-130, R-184).
 */
export function isStalled(exercise: Pick<Exercise, 'sessions'>): boolean {
  const both = halves(exercise);
  return both !== null && both.recent < both.before * WEAKER;
}

/** Two places of one exercise are one exercise. */
const countOf = (items: readonly Exercise[]): number =>
  new Set(items.map(({ exerciseId }) => exerciseId)).size;

const lastIn = (sessions: readonly Done[], week: number): Done | undefined =>
  sessions.filter(({ daysAgo }) => daysAgo >= week * WEEK && daysAgo < (week + 1) * WEEK).at(-1);

/**
 * Repetitions of a week against the week before, with the same weight only: more weight and
 * fewer repetitions is progress. Null when no exercise was done with one weight in both.
 */
function sameWeight(items: readonly Exercise[], week: number): number | null {
  let [now, before] = [0, 0];
  for (const { sessions } of items) {
    const [newer, older] = [lastIn(sessions, week), lastIn(sessions, week + 1)];
    if (!newer || !older || newer.grams !== older.grams || newer.grams <= 0) continue;
    now += newer.totalReps;
    before += older.totalReps;
  }
  return before > 0 ? now / before : null;
}

/** The fall of the last two weeks, each a tenth below the one before (docs/09 §6.4); or null. */
export function fewerReps(items: readonly Exercise[]): number | null {
  const [now, last] = [sameWeight(items, 0), sameWeight(items, 1)];
  return now !== null && last !== null && now < FEWER && last < FEWER ? 1 - now * last : null;
}

const longestAgo = (items: readonly Exercise[]): number =>
  Math.max(-1, ...items.flatMap(({ sessions }) => sessions.map(({ daysAgo }) => daysAgo)));

/** A week with half of the sets and the same weights, when the body seems to need it. */
export function deloadOf({ items, planId, planDays, sinceLighterWeek }: DeloadFacts): Deload[] {
  const isRested = sinceLighterWeek === null || sinceLighterWeek >= TRAINING_DAYS;
  if (longestAgo(items) < TRAINING_DAYS || !isRested) return [];
  const stalled = countOf(items.filter(isStalled));
  const compared = countOf(items.filter((one) => halves(one) !== null));
  const isMost = stalled >= STALLED && stalled >= compared * SHARE;
  const drop = fewerReps(items);
  if (!isMost && drop === null) return [];
  const key = `deload:${planId}:${Math.floor(planDays / TRAINING_DAYS)}`;
  return [{ kind: 'deload', key, stalled, drop: Math.round((drop ?? 0) * PERCENT) }];
}

export interface LighterWeek {
  readonly first: LocalDate;
  readonly last: LocalDate;
}

const MONDAY_AFTER = 8;
const SUNDAY = 6;

/** "Od poniedziałku": the whole next week, never the rest of this one. */
export function lighterWeekAfter(accepted: LocalDate): LighterWeek {
  const first = accepted.plusDays(MONDAY_AFTER - accepted.isoWeekday);
  return { first, last: first.plusDays(SUNDAY) };
}

/** While it lasts, and not a day longer: from zero to six days before its last day. */
export const isLighterNow = (sinceLighterWeek: number | null): boolean =>
  sinceLighterWeek !== null && sinceLighterWeek <= 0 && sinceLighterWeek > -WEEK;
