import { contentItems } from '@/platform/db/schema/content';
import type { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

type Phone = ReturnType<typeof createLocalDatabase>;

interface Item {
  readonly key: string;
  readonly sets?: number;
  readonly rest?: number;
  readonly setType?: 'weight_reps' | 'reps_only' | 'bodyweight' | 'time' | 'cardio';
  readonly isUnilateral?: boolean;
  readonly shortName?: string;
  readonly superset?: string;
}

export function addExercise({ db }: Phone, item: Item): void {
  const { key, isUnilateral = false, shortName, setType = 'weight_reps' } = item;
  const data = {
    name_pl: `Full name of ${key}`,
    short_pl: shortName ?? null,
    equipment: 'cable',
    equipment_detail_pl: 'wyciąg górny',
    unilateral: isUnilateral,
    default_set_type: setType,
  };
  db.insert(contentItems).values({ id: key, kind: 'exercises', data }).onConflictDoNothing().run();
}

/** An active plan with one day. */
export function addDay(phone: Phone, id: string, items: readonly Item[]): void {
  const { local } = phone;
  local.save('plans', 'plan', { created_at: 1, name: 'Plan', source: 'own', status: 'active' });
  local.save('plan_days', id, {
    created_at: 1,
    plan_id: 'plan',
    name: 'Góra',
    weekdays: [1, 3],
    position: 0,
  });
  items.forEach((item, position) => {
    addExercise(phone, item);
    local.save('plan_items', `${id}-${position}`, {
      created_at: 1,
      plan_day_id: id,
      exercise_id: item.key,
      position,
      set_type: item.setType ?? 'weight_reps',
      sets: item.sets ?? 3,
      reps_min: 8,
      reps_max: 12,
      rest_s: item.rest ?? null,
      unilateral: item.isUnilateral ?? null,
      warmup_sets: 0,
      superset_group: item.superset ?? null,
    });
  });
}
