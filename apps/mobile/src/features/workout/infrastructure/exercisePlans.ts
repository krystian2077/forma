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
  readonly gear: string;
  readonly isUnilateral: boolean;
  readonly isCompound: boolean;
  readonly loadBasis: 'perHand' | 'withBar' | null;
}

/** The part of a content file used here; see `toExercise` of the library. */
interface ContentData {
  readonly name_pl?: string;
  readonly short_pl?: string | null;
  readonly equipment?: string;
  readonly equipment_detail_pl?: string | null;
  readonly unilateral?: boolean;
  readonly mechanic?: string;
  readonly default_set_type?: SetType;
}

const BARS = ['barbell', 'ez_bar', 'smith'];

/** One dumbbell in each hand is weighed by one; a bar counts together with the plates. */
function loadBasisOf({ equipment, unilateral }: ContentData): Description['loadBasis'] {
  if (equipment === 'dumbbell' && !unilateral) return 'perHand';
  return equipment && BARS.includes(equipment) ? 'withBar' : null;
}

const UNKNOWN: Description = {
  name: UNKNOWN_EXERCISE,
  equipment: '',
  gear: '',
  isUnilateral: false,
  isCompound: false,
  loadBasis: null,
};

/** From the library, or an exercise of the person's own. */
export function describeExercise(db: Database, id: string): Description {
  const item = db.select().from(contentItems).where(eq(contentItems.id, id)).get();
  if (item) {
    const data = item.data as ContentData;
    return {
      name: data.short_pl ?? data.name_pl ?? UNKNOWN.name,
      equipment: data.equipment_detail_pl ?? data.equipment ?? '',
      gear: data.equipment ?? '',
      isUnilateral: data.unilateral ?? false,
      isCompound: data.mechanic === 'compound',
      loadBasis: loadBasisOf(data),
    };
  }
  const own = db.select().from(exercises).where(eq(exercises.id, id)).get();
  return own
    ? {
        name: own.name,
        equipment: own.equipment,
        gear: own.equipment,
        isUnilateral: own.unilateral,
        isCompound: false,
        loadBasis: null,
      }
    : UNKNOWN;
}

/** Null for an exercise nobody knows. */
export function setTypeOf(db: Database, id: string): SetType | null {
  const item = db.select().from(contentItems).where(eq(contentItems.id, id)).get();
  if (item) return (item.data as ContentData).default_set_type ?? 'weight_reps';
  const own = db.select().from(exercises).where(eq(exercises.id, id)).get();
  return own?.default_set_type ?? null;
}

const KINDS: readonly SetType[] = ['weight_reps', 'reps_only', 'bodyweight', 'time', 'cardio'];

/** Null for a kind that a newer version of the app made. */
const shapeOf = (kind: SetType, isUnilateral: boolean): DraftShape | null =>
  KINDS.includes(kind) ? { kind, isUnilateral } : null;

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

const orNull = <Value>(value: Value | null | undefined): Value | null => value ?? null;

const ofItem = (item: PlanItem | undefined) => ({
  planItemId: orNull(item?.id),
  plannedSets: item?.sets ?? FREE_SETS,
  reps: repsOf(item),
  seconds: orNull(item?.duration_s),
  rest: orNull(item?.rest_s),
  superset: orNull(item?.superset_group),
});

export function exercisePlan(db: Database, source: PlanSource): ExercisePlan {
  const { exerciseId, setType, item } = source;
  const { name, equipment, gear, isUnilateral, isCompound, loadBasis } = describeExercise(
    db,
    exerciseId,
  );
  // After a swap the item still describes the exercise it was made for.
  const planned = item?.exercise_id === exerciseId ? item.unilateral : null;
  return {
    ...ofItem(item),
    exerciseId: createId(exerciseId),
    name,
    equipment,
    gear,
    isCompound,
    loadBasis,
    shape: shapeOf(setType, planned ?? isUnilateral),
    setType,
  };
}
