import bundled from '@/platform/content/bundled.json';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';

import plan from '../../../content/seed/example_5day_plan.json';

const DAY = 86_400_000;
const HOUR = 3_600_000;

const ids = new Map(bundled.exercises.map(({ id, data }) => [data.base_key, id]));
const sidesOf = new Map(bundled.exercises.map(({ data }) => [data.base_key, data.unilateral]));

const pad = (value: number) => String(value).padStart(2, '0');
const dayOf = (at: number): string => {
  const date = new Date(at);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** The example plan. The same ids every time, so that a scenario can be repeated. */
export function seedPlan(local: LocalDatabase): void {
  local.transaction(() => {
    local.save('plans', 'plan', {
      created_at: 1,
      name: plan.name,
      source: 'own',
      status: 'active',
    });
    plan.days.forEach((day, position) => {
      const id = `day-${position}`;
      const row = { created_at: 1, plan_id: 'plan', name: day.name, position };
      local.save('plan_days', id, { ...row, weekdays: day.weekdays });
      day.items.forEach((item, index) =>
        local.save('plan_items', `${id}-${index}`, {
          created_at: 1,
          plan_day_id: id,
          exercise_id: ids.get(item.exercise) ?? item.exercise,
          position: index,
          set_type: 'weight_reps',
          sets: item.sets,
          reps_min: item.reps[0] ?? null,
          reps_max: item.reps[1] ?? null,
          rest_s: item.rest_s,
          unilateral: null,
          warmup_sets: 0,
        }),
      );
    });
  });
}

interface Past {
  readonly at: number;
  readonly day: number;
  readonly week: number;
}

function seedWorkout(local: LocalDatabase, { at, day, week }: Past): void {
  const planned = plan.days[day];
  if (!planned) return;
  const id = `past-${week}-${day}-${at}`;
  const grams = (index: number) => 30_000 + index * 5_000 + week * 2_500;
  const repsOf = (set: number) => 12 - set - (week % 2);
  const perSet = (index: number) =>
    [0, 1, 2].reduce((sum, set) => sum + grams(index) * repsOf(set), 0);
  const isSplit = (key: string) => sidesOf.get(key) ?? false;
  local.save('sessions', id, {
    created_at: at,
    plan_day_id: `day-${day}`,
    name_snapshot: planned.name,
    local_date: dayOf(at),
    started_at: at,
    ended_at: at + HOUR,
    status: 'finished',
    duration_s: HOUR / 1000,
    total_volume_g: planned.items.reduce(
      (sum, item, index) => sum + perSet(index) * (isSplit(item.exercise) ? 2 : 1),
      0,
    ),
    total_sets: planned.items.length * 3,
    source: 'phone',
  });
  planned.items.forEach((item, index) => {
    const parent = `${id}-${index}`;
    local.save('session_exercises', parent, {
      created_at: at,
      session_id: id,
      exercise_id: ids.get(item.exercise) ?? item.exercise,
      position: index,
      plan_item_id: `day-${day}-${index}`,
      skipped: false,
      set_type: 'weight_reps',
    });
    const sides = isSplit(item.exercise) ? (['left', 'right'] as const) : (['both'] as const);
    for (const position of [0, 1, 2]) {
      for (const side of sides) {
        local.save('sets', `${parent}-${position}-${side}`, {
          created_at: at,
          session_exercise_id: parent,
          position,
          side,
          is_warmup: false,
          weight_g: grams(index),
          reps: repsOf(position),
          completed_at: at + position * 60_000,
        });
      }
    }
  });
}

/** Full weeks of the plan before the week of `now`. */
export function seedHistory(local: LocalDatabase, now: Date, weeks: number): void {
  const monday = new Date(now);
  monday.setHours(17, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  local.transaction(() => {
    for (let week = 0; week < weeks; week += 1) {
      const start = monday.getTime() - (weeks - week) * 7 * DAY;
      plan.days.forEach(({ weekdays }, day) =>
        weekdays.forEach((weekday) =>
          seedWorkout(local, { at: start + (weekday - 1) * DAY, day, week }),
        ),
      );
    }
  });
}

/** As if it had come from the server. */
export function seedProfile(local: LocalDatabase, step: string): void {
  local.save('profile', 'profile', {
    created_at: Date.UTC(2026, 6, 1),
    display_name: 'Ada',
    height_mm: null,
    birth_year: null,
    goal: null,
    weight_unit: 'kg',
    distance_unit: 'km',
    locale: 'pl',
    onboarding_step: step,
  });
}
