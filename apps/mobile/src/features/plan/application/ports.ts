import type { LocalDate } from '@/core/domain/LocalDate';

import type { PlanDay, SetType } from '../domain/planDay';
import type { Program } from '../domain/program';
import type { PlanLength } from '../domain/progress';

export interface Plan {
  readonly id: string;
  readonly name: string;
  /** When it was begun, in milliseconds. */
  readonly createdAt: number;
  readonly days: readonly PlanDay[];
  /** Only a ready-made plan knows how long it lasts; null for every other plan. */
  readonly length: PlanLength | null;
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

/** Where a whole plan came from. */
export interface PlanOrigin {
  readonly name: string;
  readonly program: Pick<Program, 'id' | 'version' | 'weeks'> | null;
}

export interface PlanRepository {
  /** Null until there is one. */
  current(): Plan | null;
  day(id: string): PlanDay | null;
  /** A new day joins the plan at the end; without a plan it begins one. Only changes are written. */
  saveDay(day: PlanDay): void;
  removeDay(id: string): void;
  /** Every other plan goes to the archive. */
  begin(origin: PlanOrigin, days: readonly PlanDay[], from: LocalDate): void;
  /** The newest first. */
  archived(): readonly ArchivedPlan[];
  restore(planId: string): void;
  /** A plan somebody sent goes straight to the archive; the plan in use stays. */
  keepShared(name: string, days: readonly PlanDay[]): void;
  item(id: string): { readonly day: PlanDay } | null;
  programs(): readonly Program[];
}
