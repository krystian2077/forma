import type { IsoWeekday } from '@/core/domain/LocalDate';

export type SetType = 'weight_reps' | 'reps_only' | 'bodyweight' | 'time' | 'cardio';

/**
 * What the recipient gets of one exercise: how it is done, never what was lifted.
 * An exercise of the library goes by its key; one of the person's own by its name only.
 */
export interface SharedItem {
  readonly baseKey: string | null;
  readonly name: string;
  readonly setType: SetType;
  readonly sets: number;
  readonly reps: readonly [number, number] | null;
  readonly durationS: number | null;
  readonly distanceM: number | null;
  readonly restS: number | null;
  readonly isUnilateral: boolean;
  readonly superset: string | null;
  readonly warmups: number;
}

export interface SharedDay {
  readonly name: string;
  readonly weekdays: readonly IsoWeekday[];
  readonly items: readonly SharedItem[];
}

/** A plan as it travels: no history, no notes, no identifiers of people or records. */
export interface PlanSnapshot {
  readonly name: string;
  readonly days: readonly SharedDay[];
}

/** The plan of the sender, as much of it as a snapshot needs. */
export interface SharablePlan {
  readonly name: string;
  readonly days: readonly {
    readonly name: string;
    readonly weekdays: readonly IsoWeekday[];
    readonly items: readonly {
      readonly exerciseId: string;
      readonly setType: SetType;
      readonly sets: number;
      readonly reps: readonly [number, number] | null;
      readonly durationS: number | null;
      readonly distanceM: number | null;
      readonly restS: number | null;
      readonly isUnilateral: boolean | null;
      readonly superset: string | null;
      readonly warmups: number;
    }[];
  }[];
}

export interface DescribedExercise {
  /** Null for an exercise the person made themselves. */
  readonly key: string | null;
  readonly name: string;
}

/** The server takes at most this many (backend/apps/sharing/schemas.py). */
export const MOST_DAYS = 14;
export const MOST_ITEMS = 50;
const LONGEST_SUPERSET = 20;

/** Null without a day to share. An exercise nobody can name is left out. */
export function toSnapshot(
  plan: SharablePlan,
  describe: (exerciseId: string) => DescribedExercise | null,
): PlanSnapshot | null {
  const days = plan.days.slice(0, MOST_DAYS).map(({ name, weekdays, items }): SharedDay => ({
    name,
    weekdays,
    items: items.slice(0, MOST_ITEMS).flatMap((item): SharedItem[] => {
      const exercise = describe(item.exerciseId);
      if (!exercise) return [];
      // Field by field: whatever else a plan item carries (its id, a note) stays home.
      const { setType, sets, reps, durationS, distanceM, restS, warmups } = item;
      return [
        {
          baseKey: exercise.key,
          name: exercise.name,
          setType,
          sets,
          reps,
          durationS,
          distanceM,
          restS,
          isUnilateral: item.isUnilateral ?? false,
          superset: item.superset?.slice(0, LONGEST_SUPERSET) ?? null,
          warmups,
        },
      ];
    }),
  }));
  return days.length > 0 ? { name: plan.name, days } : null;
}

/** One training of the week: a day done on two weekdays is one training twice. */
export interface Training {
  readonly name: string;
  readonly times: number;
}

export const trainingsOf = ({ days }: PlanSnapshot): readonly Training[] =>
  days.map(({ name, weekdays }) => ({ name, times: Math.max(1, weekdays.length) }));

/** How many times a week, as the header of the card says it. */
export const timesAWeek = (snapshot: PlanSnapshot): number =>
  trainingsOf(snapshot).reduce((sum, { times }) => sum + times, 0);

/** An exercise of the recipient's library that stands for a shared one. */
export interface ResolvedExercise {
  readonly exerciseId: string;
}

export interface CopiedItem extends Omit<SharedItem, 'baseKey' | 'name' | 'isUnilateral'> {
  readonly id: string;
  readonly exerciseId: string;
  /** Null: as the exercise is done by itself. */
  readonly isUnilateral: boolean | null;
  readonly note: null;
}

export interface CopiedDay {
  readonly id: string;
  readonly name: string;
  readonly weekdays: readonly IsoWeekday[];
  readonly items: readonly CopiedItem[];
}

export interface Copy {
  readonly days: readonly CopiedDay[];
  /** Exercises the recipient's library does not know. */
  readonly skipped: number;
}

/**
 * The recipient's own copy, with new identifiers. A day of which nothing is known is left out:
 * an empty training would only be in the way.
 */
export function copyOf(
  { days }: PlanSnapshot,
  resolve: (item: SharedItem) => ResolvedExercise | null,
  nextId: () => string,
): Copy {
  let skipped = 0;
  const copied = days.flatMap(({ name, weekdays, items }): CopiedDay[] => {
    const known = items.flatMap((shared): CopiedItem[] => {
      const exercise = resolve(shared);
      if (!exercise) {
        skipped += 1;
        return [];
      }
      const { baseKey: _key, name: _name, isUnilateral, ...how } = shared;
      const { exerciseId } = exercise;
      // False travels for "as the exercise is done", so only a one-sided choice is kept.
      return [{ ...how, id: nextId(), exerciseId, isUnilateral: isUnilateral || null, note: null }];
    });
    if (known.length === 0 && items.length > 0) return [];
    return [{ id: nextId(), name, weekdays, items: known }];
  });
  return { days: copied, skipped };
}
