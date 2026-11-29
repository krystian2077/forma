import { badgesFor, fullWeekKey, type BadgeInput } from '../domain/badges';
import { isReadyForMore } from '../domain/comparison';
import { bestOf, bySession, performances, wholeLifts, type Performance } from '../domain/lifts';
import type { HistoryRepository, PastWorkout } from './ports';
import { doneIn, eventsIn, type Done } from './summary';

const BALANCED_SESSIONS = 4;
const BALANCED_DIFFERENCE = 0.05;

export interface Awarding {
  readonly repository: HistoryRepository;
  /** Every training of the plan done in the week of the first of these, the latest. */
  readonly isWeekFull: (workouts: readonly PastWorkout[]) => boolean;
}

const heaviestIn = (sets: readonly Performance[]): number => bestOf(wholeLifts(sets))?.grams ?? 0;

/** "3 × 12" last time and more weight today. */
function hasLeveledUp(repository: HistoryRepository, workout: PastWorkout, done: Done): boolean {
  const past = performances(
    repository.setsOf(done.exerciseId).filter(({ startedAt }) => startedAt < workout.startedAt),
  );
  const sessionId = past.at(-1)?.sessionId;
  if (!sessionId) return false;
  const before = doneIn(repository.exercisesOf(sessionId)).find(
    ({ exerciseId }) => exerciseId === done.exerciseId,
  );
  if (!before?.target || !isReadyForMore(before.sets, before.target)) return false;
  return heaviestIn(done.sets) > heaviestIn(before.sets);
}

const volumeOf = (sets: readonly Performance[], side: 'left' | 'right'): number =>
  sets.reduce((sum, set) => sum + (set[side] ? set[side].grams * set[side].reps : 0), 0);

function isEven(sets: readonly Performance[]): boolean {
  const [left, right] = [volumeOf(sets, 'left'), volumeOf(sets, 'right')];
  const more = Math.max(left, right);
  return more > 0 && Math.abs(left - right) <= more * BALANCED_DIFFERENCE;
}

/** Left and right alike in the last four workouts with this exercise. */
function isBalanced(repository: HistoryRepository, workout: PastWorkout, done: Done): boolean {
  if (!done.sets.some(({ left, right }) => left && right)) return false;
  const known = repository
    .setsOf(done.exerciseId)
    .filter(({ startedAt }) => startedAt <= workout.startedAt);
  const last = bySession(performances(known)).slice(-BALANCED_SESSIONS);
  return last.length === BALANCED_SESSIONS && last.every(isEven);
}

/**
 * Gives what a workout earned. Every badge has one key, so awarding again changes nothing: a killed
 * app simply awards at the next start.
 */
export function award({ repository, isWeekFull }: Awarding, id: string): void {
  const workout = repository.workout(id);
  if (!workout) return;
  const known = repository.workouts().filter(({ startedAt }) => startedAt <= workout.startedAt);
  const done = doneIn(repository.exercisesOf(id));
  const events = done.flatMap(({ exerciseId }) => eventsIn(repository.setsOf(exerciseId), workout));
  const input: BadgeInput = {
    date: workout.date,
    firstDate: known.at(-1)?.date ?? workout.date,
    workouts: known.length,
    grams: known.reduce((sum, { grams }) => sum + grams, 0),
    hasWeightRecord: events.some(({ kind }) => kind === 'weight'),
    hasRepsRecord: events.some(({ kind }) => kind === 'reps'),
    isWeekFull: isWeekFull(known),
    hadFullWeek: (monday) => repository.hasBadge(fullWeekKey(monday)),
    hasLeveledUp: done.some((exercise) => hasLeveledUp(repository, workout, exercise)),
    isBalanced: done.some((exercise) => isBalanced(repository, workout, exercise)),
  };
  repository.atomically(() => {
    for (const badge of badgesFor(input)) {
      if (!repository.hasBadge(badge.key)) repository.keepBadge(badge, workout);
    }
  });
}
