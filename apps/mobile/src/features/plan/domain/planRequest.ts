import type { Muscle } from '@/core/domain/Muscle';

import type { Part, RuledProgram } from './planRules';

export const DAY_COUNTS = [2, 3, 4, 5, 6] as const;
export type DayCount = (typeof DAY_COUNTS)[number];
export const MINUTES = [45, 60, 90] as const;
export type Minutes = (typeof MINUTES)[number];
export type Goal = RuledProgram['goal'];
export const LIMITS = ['knees', 'back', 'shoulders'] as const;
export type Limit = (typeof LIMITS)[number];

export interface PlanRequest {
  readonly days: DayCount;
  readonly minutes: Minutes;
  readonly goal: Goal;
  readonly priority: readonly Part[];
  /** What there is in the gym; the weight of the body is always there. */
  readonly equipment: readonly string[];
  readonly limits: readonly Limit[];
}

/** What the generator has to know about an exercise. */
export interface PoolExercise {
  readonly key: string;
  readonly equipment: string;
  readonly primaryMuscles: readonly Muscle[];
  readonly secondaryMuscles: readonly Muscle[];
  readonly isCompound: boolean;
  readonly level: string;
  readonly setType: string;
  readonly popularity: number;
}

export interface GeneratedItem {
  readonly exercise: string;
  readonly sets: number;
  readonly reps: readonly [number, number];
  readonly restS: number;
}

export type DayKind = 'full' | 'upper' | 'lower' | 'push' | 'pull' | 'legs' | 'glutes';

export interface GeneratedDay {
  readonly key: string;
  readonly kind: DayKind;
  /** "A", "B"; empty when there is only one such day. */
  readonly letter: string;
  readonly weekday: 1 | 2 | 3 | 4 | 5 | 6;
  readonly items: readonly GeneratedItem[];
}

export interface GeneratedPlan {
  readonly days: readonly GeneratedDay[];
  /** Rules that cannot be kept with what there is; empty for a good plan. */
  readonly broken: readonly string[];
}
