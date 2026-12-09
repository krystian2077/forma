import type { TableName } from '@forma/api';

import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';
import type { Exercise, ExerciseCatalog } from '@/features/library';
import {
  createSqlitePlan,
  DayEditor,
  PlanStore,
  type PlanExercise,
  type PlanServices,
} from '@/features/plan';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { contentLanguage, i18n } from '@/platform/i18n/i18n';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly catalog: ExerciseCatalog;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

const TABLES: readonly TableName[] = ['plans', 'plan_days', 'plan_items'];

const toPlanExercise = (exercise: Exercise): PlanExercise => ({
  id: exercise.id,
  name: exercise.shortName,
  equipment: exercise.equipmentDetail ?? exercise.equipment,
  setType: exercise.setType,
  isUnilateral: exercise.isUnilateral,
});

/** Joins the plan with the library: neither feature knows the other one's store. */
export function createPlan({ local, catalog, ids, clock }: Dependencies): PlanServices {
  const exercises = {
    find(id: string) {
      const found = catalog.find(id);
      return found ? toPlanExercise(found) : null;
    },
    byKey(key: string) {
      const found = catalog.all().find((one) => one.key === key);
      return found ? toPlanExercise(found) : null;
    },
  };
  const repository = createSqlitePlan({
    local,
    ids,
    now: () => clock.now().getTime(),
    ownName: i18n.t('plan.ownName'),
    language: contentLanguage,
  });
  const store = new PlanStore({ repository, exercises, ids, clock });
  local.subscribe((tables) => {
    if (TABLES.some((table) => tables.has(table))) store.refresh();
  });
  // Names of exercises and ready-made plans.
  catalog.subscribe(store.refresh);
  return { store, exercises, editor: new DayEditor({ repository, exercises, ids }) };
}
