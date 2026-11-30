import type { LocalDate } from '@/core/domain/LocalDate';

import type { PlanDay, SetType } from '../domain/planDay';
import type { Program } from '../domain/program';

export interface Plan {
  readonly id: string;
  readonly name: string;
  readonly days: readonly PlanDay[];
}

export interface ArchivedPlan {
  readonly id: string;
  readonly name: string;
  readonly days: number;
  readonly archivedAt: number;
}

/** What a plan has to know about an exercise. */
export interface PlanExercise {
  readonly id: string;
  readonly name: string;
  readonly equipment: string;
  readonly setType: SetType;
  readonly isUnilateral: boolean;
}

/** The library, from where a plan stands. */
export interface PlanExercises {
  find(id: string): PlanExercise | null;
  /** By the name that programs use. */
  byKey(key: string): PlanExercise | null;
}

export interface PlanRepository {
  /** Null until there is one. */
  current(): Plan | null;
  day(id: string): PlanDay | null;
  /** A new day joins the plan at the end; without a plan it begins one. Only changes are written. */
  saveDay(day: PlanDay): void;
  removeDay(id: string): void;
  /** Every other plan goes to the archive. */
  begin(program: Program, days: readonly PlanDay[], from: LocalDate): void;
  /** The newest first. */
  archived(): readonly ArchivedPlan[];
  restore(planId: string): void;
  item(id: string): { readonly day: PlanDay } | null;
  programs(): readonly Program[];
}
