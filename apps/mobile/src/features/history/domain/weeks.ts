import type { LocalDate } from '@/core/domain/LocalDate';

const WEEK = 7;

interface Workout {
  readonly date: LocalDate;
  readonly sets: number;
  readonly grams: number;
}

export interface Week {
  readonly monday: LocalDate;
  readonly workouts: number;
  readonly sets: number;
  readonly grams: number;
}

/** The last weeks, the current one at the end. */
export function weeksUpTo(
  today: LocalDate,
  count: number,
  workouts: readonly Workout[],
): readonly Week[] {
  const monday = today.startOfWeek();
  return Array.from({ length: count }, (_, index) => {
    const start = monday.plusDays((index + 1 - count) * WEEK);
    const inside = workouts.filter(({ date }) => date.startOfWeek().equals(start));
    return {
      monday: start,
      workouts: inside.length,
      sets: inside.reduce((sum, { sets }) => sum + sets, 0),
      grams: inside.reduce((sum, { grams }) => sum + grams, 0),
    };
  });
}

/**
 * How many weeks in a row had a workout. The current week only adds to it: until Sunday there is
 * still time.
 */
export function weeksInARow(today: LocalDate, workouts: readonly Pick<Workout, 'date'>[]): number {
  const trained = new Set(workouts.map(({ date }) => date.startOfWeek().toString()));
  const monday = today.startOfWeek();
  let count = trained.has(monday.toString()) ? 1 : 0;
  for (let back = 1; trained.has(monday.plusDays(-back * WEEK).toString()); back += 1) count += 1;
  return count;
}
