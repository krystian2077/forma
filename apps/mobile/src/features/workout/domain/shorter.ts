import { restOf } from '@/core/domain/Rest';

interface Fitting {
  readonly plannedSets: number;
  /** Seconds the plan gives; null: the exercise decides. */
  readonly rest: number | null;
  readonly isCompound: boolean;
}

const SET_S = 40;
const WARMUP_MINUTES = 5;
const FEWEST_SETS = 2;
const FEWEST_EXERCISES = 2;

/** docs/09 §7, with the rests the timer will really give: the plan, the person, the exercise. */
export function minutesOf(exercises: readonly Fitting[], setting = -1): number {
  const seconds = exercises.reduce(
    (sum, { plannedSets, rest, isCompound }) =>
      sum + plannedSets * (SET_S + restOf({ planned: rest, setting, isCompound })),
    0,
  );
  return seconds / 60 + WARMUP_MINUTES;
}

/** Of the longest ones, the last and lightest: the main lifts of the day stay as they are. */
function lessOf<Exercise extends Fitting>(exercises: readonly Exercise[]): Exercise[] | null {
  const order = exercises
    .map((exercise, index) => ({ exercise, index }))
    .filter(({ exercise }) => exercise.plannedSets > FEWEST_SETS)
    .sort(
      (a, b) =>
        b.exercise.plannedSets - a.exercise.plannedSets ||
        Number(a.exercise.isCompound) - Number(b.exercise.isCompound) ||
        b.index - a.index,
    );
  const [first] = order;
  if (first) {
    return exercises.map((one, index) =>
      index === first.index ? { ...one, plannedSets: one.plannedSets - 1 } : one,
    );
  }
  if (exercises.length <= FEWEST_EXERCISES) return null;
  const last = [...exercises].reverse().find((one) => !one.isCompound) ?? exercises.at(-1);
  return exercises.filter((one) => one !== last);
}

/**
 * "Mam 30 minut": the same day, fewer sets first and fewer exercises then, until it fits. What is
 * done is still a whole workout of the plan (docs/22 §2, the minimum version).
 */
export function shorter<Exercise extends Fitting>(
  exercises: readonly Exercise[],
  { minutes, setting = -1 }: { readonly minutes: number; readonly setting?: number },
): readonly Exercise[] {
  let current: readonly Exercise[] = exercises;
  while (minutesOf(current, setting) > minutes) {
    const next = lessOf(current);
    if (!next) break;
    current = next;
  }
  return current;
}
