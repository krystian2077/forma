import type { IsoWeekday, LocalDate } from '@/core/domain/LocalDate';

/** A ready-made plan says how many weeks it lasts; it is counted from the day it was begun. */
export interface PlanLength {
  readonly weeks: number;
  readonly startedOn: LocalDate;
}

/** What comes next in the plan. Its own weekly changes are not carried out, so not promised. */
export type Milestone =
  | { readonly kind: 'half'; readonly week: number }
  | { readonly kind: 'end'; readonly week: number }
  | { readonly kind: 'last' }
  | { readonly kind: 'over' };

export interface PlanProgress {
  /** From one to the number of weeks: past the end it stays on the last one. */
  readonly week: number;
  readonly weeks: number;
  readonly milestone: Milestone;
  /** Workouts of the plan done since it was begun. */
  readonly done: number;
  /** Workouts the week days of the plan asked for until today; today only once it is done. */
  readonly planned: number;
}

interface ProgressFacts {
  readonly length: PlanLength;
  readonly today: LocalDate;
  /** A week day once for every day of the plan on it. */
  readonly weekdays: readonly IsoWeekday[];
  /** The days of the finished workouts of the plan. */
  readonly done: readonly LocalDate[];
}

const WEEK = 7;

function milestoneOf(week: number, weeks: number): Milestone {
  const half = Math.ceil(weeks / 2);
  if (week > weeks) return { kind: 'over' };
  if (week === weeks) return { kind: 'last' };
  return week <= half ? { kind: 'half', week: half + 1 } : { kind: 'end', week: weeks };
}

/** Postęp planu (docs/06 §4, D-11): week x of y, the workouts done, and what comes next. */
export function planProgressOf({ length, today, weekdays, done }: ProgressFacts): PlanProgress {
  const { weeks, startedOn } = length;
  const days = Math.max(0, startedOn.daysUntil(today));
  const week = Math.floor(days / WEEK) + 1;
  const since = done.filter((day) => !day.isBefore(startedOn) && !today.isBefore(day));
  const doneToday = since.filter((day) => day.equals(today)).length;
  let planned = 0;
  for (let past = 0; past < days; past += 1) {
    const day = startedOn.plusDays(past);
    planned += weekdays.filter((one) => one === day.isoWeekday).length;
  }
  const plannedToday = weekdays.filter((one) => one === today.isoWeekday).length;
  return {
    week: Math.min(week, weeks),
    weeks,
    milestone: milestoneOf(week, weeks),
    done: since.length,
    planned: planned + Math.min(plannedToday, doneToday),
  };
}
