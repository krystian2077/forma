import { eq } from 'drizzle-orm';

import { createId } from '@/core/domain/Id';
import type { Database } from '@/platform/db/Database';
import { exercises } from '@/platform/db/schema/account';
import { contentItems } from '@/platform/db/schema/content';
import type { planItems } from '@/platform/db/schema/plan';

import type { ExercisePlan } from '../application/workout';
import { UNKNOWN_EXERCISE } from '../domain/overview';
import type { DraftShape } from '../domain/setDraft';

type PlanItem = typeof planItems.$inferSelect;
type SetType = ExercisePlan['setType'];

interface Description {
  readonly name: string;
  readonly equipment: string;
  readonly isUnilateral: boolean;
}

/** The part of a content file used here; see `toExercise` of the library. */
interface ContentData {
  readonly name_pl?: string;
  readonly short_pl?: string | null;
  readonly equipment?: string;
  readonly equipment_detail_pl?: string | null;
  readonly unilateral?: boolean;
  readonly default_set_type?: SetType;
}

const UNKNOWN: Description = { name: UNKNOWN_EXERCISE, equipment: '', isUnilateral: false };

/** From the library, or an exercise of the person's own. */
export function describeExercise(db: Database, id: string): Description {
  const item = db.select().from(contentItems).where(eq(contentItems.id, id)).get();
  if (item) {
    const data = item.data as ContentData;
    return {
      name: data.short_pl ?? data.name_pl ?? UNKNOWN.name,
      equipment: data.equipment_detail_pl ?? data.equipment ?? '',
      isUnilateral: data.unilateral ?? false,
    };
  }
  const own = db.select().from(exercises).where(eq(exercises.id, id)).get();
  return own ? { name: own.name, equipment: own.equipment, isUnilateral: own.unilateral } : UNKNOWN;
}

/** Null for an exercise nobody knows. */
export function setTypeOf(db: Database, id: string): SetType | null {
  const item = db.select().from(contentItems).where(eq(contentItems.id, id)).get();
  if (item) return (item.data as ContentData).default_set_type ?? 'weight_reps';
  const own = db.select().from(exercises).where(eq(exercises.id, id)).get();
  return own?.default_set_type ?? null;
}

/** Time, body weight and cardio come with Session 9. */
function shapeOf(setType: SetType, isUnilateral: boolean): DraftShape | null {
  const isKnown = setType === 'weight_reps' || setType === 'reps_only';
  return isKnown ? { kind: setType, isUnilateral } : null;
}

/** Of an exercise that no plan describes. */
const FREE_SETS = 3;

interface PlanSource {
  readonly exerciseId: string;
  readonly setType: SetType;
  readonly item: PlanItem | undefined;
}

const repsOf = (item: PlanItem | undefined): ExercisePlan['reps'] => {
  const { reps_min: from, reps_max: to } = item ?? {};
  return from != null && to != null ? [from, to] : null;
};

export function exercisePlan(db: Database, source: PlanSource): ExercisePlan {
  const { exerciseId, setType, item } = source;
  const { name, equipment, isUnilateral } = describeExercise(db, exerciseId);
  // After a swap the item still describes the exercise it was made for.
  const planned = item?.exercise_id === exerciseId ? item.unilateral : null;
  return {
    exerciseId: createId(exerciseId),
    planItemId: item?.id ?? null,
    name,
    equipment,
    plannedSets: item?.sets ?? FREE_SETS,
    reps: repsOf(item),
    rest: item?.rest_s ?? null,
    shape: shapeOf(setType, planned ?? isUnilateral),
    setType,
  };
}
