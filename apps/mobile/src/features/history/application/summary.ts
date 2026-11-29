import type { LocalDate } from '@/core/domain/LocalDate';

import {
  compare,
  isReadyForMore,
  weeksSinceStronger,
  type Comparison,
  type Target,
} from '../domain/comparison';
import { performances, type LiftedSet, type Performance } from '../domain/lifts';
import { recordsOf, type RecordEvent } from '../domain/records';
import type { EarnedBadge, HistoryRepository, PastExercise, PastWorkout } from './ports';

export interface SummaryRecord {
  readonly exerciseId: string;
  readonly name: string;
  readonly event: RecordEvent;
}

export interface SummaryRow {
  readonly exerciseId: string;
  readonly name: string;
  readonly comparison: Comparison;
}

export interface Summary {
  readonly workout: PastWorkout;
  readonly isFirst: boolean;
  readonly records: readonly SummaryRecord[];
  /** The day compared with; null when every exercise has a previous time of its own. */
  readonly comparedWith: LocalDate | null;
  readonly rows: readonly SummaryRow[];
  readonly ready: readonly { readonly name: string; readonly target: Target }[];
  /** "Najmocniejsza Góra od 4 tygodni". */
  readonly strongestWeeks: number | null;
  readonly badges: readonly EarnedBadge[];
}

export interface Done {
  readonly exerciseId: string;
  readonly name: string;
  readonly target: Target | null;
  readonly sets: readonly Performance[];
}

/** An exercise done twice in one workout is one exercise. */
export function doneIn(exercises: readonly PastExercise[]): readonly Done[] {
  const found = new Map<string, Done>();
  for (const { exerciseId, name, target, sets } of exercises) {
    const before = found.get(exerciseId);
    const done = [...(before?.sets ?? []), ...performances(sets)];
    if (done.length === 0) continue;
    found.set(exerciseId, { exerciseId, name, target: before?.target ?? target, sets: done });
  }
  return [...found.values()];
}

const isBefore = (workout: PastWorkout, set: LiftedSet): boolean =>
  set.startedAt < workout.startedAt;

/** All records of a workout in one exercise: the heaviest first, or only the one worth showing. */
export function eventsIn(
  history: readonly LiftedSet[],
  workout: PastWorkout,
): readonly RecordEvent[] {
  const known = history.filter((set) => isBefore(workout, set) || set.sessionId === workout.id);
  return recordsOf(performances(known)).events.filter(({ sessionId }) => sessionId === workout.id);
}

const order = (a: RecordEvent, b: RecordEvent): number =>
  Number(b.kind === 'weight') - Number(a.kind === 'weight') || b.grams - a.grams;

/** The sets of the latest workout before this one. */
export function previousSets(
  history: readonly LiftedSet[],
  workout: PastWorkout,
): readonly LiftedSet[] {
  const past = history.filter((set) => isBefore(workout, set));
  // Warm-ups alone are not a previous time.
  const last = performances(past).at(-1);
  return last ? past.filter(({ sessionId }) => sessionId === last.sessionId) : [];
}

const daysBetween = (past: PastWorkout, workout: PastWorkout): number =>
  past.date.daysUntil(workout.date);

/** Everything the screen after a workout shows (docs/09 §3–4). */
export function summaryOf(repository: HistoryRepository, id: string): Summary | null {
  const workout = repository.workout(id);
  if (!workout) return null;
  const done = doneIn(repository.exercisesOf(id));
  const histories = new Map(
    done.map(({ exerciseId }) => [exerciseId, repository.setsOf(exerciseId)] as const),
  );
  const historyOf = ({ exerciseId }: Done) => histories.get(exerciseId) ?? [];

  const earlier = repository.workouts().filter((one) => one.startedAt < workout.startedAt);
  const same = earlier.filter(
    ({ planDayId }) => planDayId !== null && planDayId === workout.planDayId,
  );
  const previous = same[0] ?? null;
  const setsBefore = (exercise: Done) =>
    previous
      ? historyOf(exercise).filter(({ sessionId }) => sessionId === previous.id)
      : previousSets(historyOf(exercise), workout);

  return {
    workout,
    isFirst: earlier.length === 0,
    records: done.flatMap((exercise) => {
      const event = [...eventsIn(historyOf(exercise), workout)].sort(order)[0];
      return event ? [{ exerciseId: exercise.exerciseId, name: exercise.name, event }] : [];
    }),
    comparedWith: previous?.date ?? null,
    rows: done.flatMap((exercise) => {
      const comparison = compare(exercise.sets, performances(setsBefore(exercise)));
      return comparison
        ? [{ exerciseId: exercise.exerciseId, name: exercise.name, comparison }]
        : [];
    }),
    ready: done.flatMap(({ name, target, sets }) =>
      target && isReadyForMore(sets, target) ? [{ name, target }] : [],
    ),
    strongestWeeks: weeksSinceStronger(
      workout.grams,
      same.map((past) => ({ daysAgo: daysBetween(past, workout), grams: past.grams })),
    ),
    badges: repository.badges().filter(({ sessionId }) => sessionId === id),
  };
}
