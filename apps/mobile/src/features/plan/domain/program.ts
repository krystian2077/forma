import type { IsoWeekday } from '@/core/domain/LocalDate';

import type { PlanItem } from './planDay';

export interface ProgramItem {
  /** The key of the exercise in the library. */
  readonly exercise: string;
  readonly sets: number;
  readonly reps: readonly [number, number] | null;
  readonly durationS: number | null;
  readonly restS: number | null;
  readonly isUnilateral: boolean | null;
}

export interface ProgramDay {
  readonly key: string;
  readonly name: string;
  readonly items: readonly ProgramItem[];
}

export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Goal = 'strength' | 'physique' | 'fitness';

/** A ready-made plan from the content. */
export interface Program {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly subtitle: string;
  readonly why: string;
  readonly safety: string;
  readonly level: Level;
  readonly goal: Goal;
  readonly daysPerWeek: number;
  readonly weeks: number;
  readonly equipment: readonly string[];
  readonly weekdays: readonly IsoWeekday[];
  readonly days: readonly ProgramDay[];
}

export type ProgramFilter = 'all' | 'home' | number;

const AT_HOME = ['bodyweight', 'dumbbell', 'band', 'kettlebell'];

export const isForHome = ({ equipment }: Program): boolean =>
  equipment.every((one) => AT_HOME.includes(one));

/** Only filters that find something. */
export function filtersOf(programs: readonly Program[]): readonly ProgramFilter[] {
  const days = [...new Set(programs.map(({ daysPerWeek }) => daysPerWeek))].sort((a, b) => a - b);
  return ['all', ...days, ...(programs.some(isForHome) ? (['home'] as const) : [])];
}

export function filtered(programs: readonly Program[], filter: ProgramFilter): readonly Program[] {
  if (filter === 'all') return programs;
  if (filter === 'home') return programs.filter(isForHome);
  return programs.filter(({ daysPerWeek }) => daysPerWeek === filter);
}

/** A program with fewer days than trainings repeats them: A, B, A. */
export function weekdaysOfDays({ days, weekdays }: Program): readonly (readonly IsoWeekday[])[] {
  return days.map((_, index) => weekdays.filter((_day, place) => place % days.length === index));
}

/** Where a single day taken from a program goes: where the program puts it, or anywhere free. */
export function freeWeekday(
  program: Program,
  key: string,
  taken: readonly IsoWeekday[],
): IsoWeekday | null {
  const index = program.days.findIndex((day) => day.key === key);
  const suggested = weekdaysOfDays(program)[index] ?? [];
  const all: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];
  return [...suggested, ...all].find((weekday) => !taken.includes(weekday)) ?? null;
}

/** What most of its exercises are done with; null for a program without repetitions. */
export function repsOf({ days }: Program): readonly [number, number] | null {
  const counts = new Map<string, { reps: readonly [number, number]; count: number }>();
  for (const { reps } of days.flatMap(({ items }) => items)) {
    if (!reps) continue;
    const key = reps.join();
    counts.set(key, { reps, count: (counts.get(key)?.count ?? 0) + 1 });
  }
  const sorted = [...counts.values()].sort((a, b) => b.count - a.count);
  return sorted[0]?.reps ?? null;
}

export const toPlanItem = (
  { sets, reps, durationS, restS, isUnilateral }: ProgramItem,
  base: PlanItem,
): PlanItem => ({ ...base, sets, reps, durationS, restS, isUnilateral });
