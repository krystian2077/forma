import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { RecordKeeper } from '../application/RecordKeeper';
import { createSqliteHistory } from '../infrastructure/sqliteHistory';

export const USER = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';
const HOUR = 3_600_000;

type Sketch = readonly [kg: number | null, reps: number, side?: 'left' | 'right'];

interface WorkoutSketch {
  readonly date: string;
  readonly day?: string | null;
  readonly status?: 'finished' | 'active' | 'discarded';
  /** Sets of every exercise; a right side belongs to the left one before it. */
  readonly sets: Readonly<Record<string, readonly Sketch[]>>;
}

const gramsOf = (kg: number | null) => (kg === null ? null : kg * 1000);

export function setUpHistory() {
  const phone = createLocalDatabase(Date.UTC(2026, 10, 30));
  const { local } = phone;
  /** Of the person, the oldest first. */
  const weighings: { date: string; grams: number }[] = [];
  const repository = createSqliteHistory({
    local,
    userId: USER,
    nameOf: (id) => `name of ${id}`,
    bodyWeights: () => weighings,
  });
  const keeper = new RecordKeeper(repository, () => Promise.resolve());

  const addSets = (parent: string, at: number, sets: readonly Sketch[]) => {
    let position = -1;
    sets.forEach(([kg, reps, side], index) => {
      if (side !== 'right') position += 1;
      local.save('sets', `${parent}-${index}`, {
        created_at: at,
        session_exercise_id: parent,
        position,
        side: side ?? 'both',
        is_warmup: false,
        weight_g: gramsOf(kg),
        reps,
        completed_at: at,
      });
    });
  };

  const addWorkout = (id: string, sketch: WorkoutSketch) => {
    const at = Date.parse(`${sketch.date}T17:00:00`);
    const all = Object.values(sketch.sets).flat();
    local.save('sessions', id, {
      created_at: at,
      plan_day_id: sketch.day ?? null,
      name_snapshot: 'Góra',
      local_date: sketch.date,
      started_at: at,
      ended_at: at + HOUR,
      status: sketch.status ?? 'finished',
      duration_s: HOUR / 1000,
      total_volume_g: all.reduce((sum, [kg, reps]) => sum + (gramsOf(kg) ?? 0) * reps, 0),
      total_sets: all.length,
      source: 'phone',
    });
    Object.entries(sketch.sets).forEach(([exercise, sets], position) => {
      const parent = `${id}-${exercise}`;
      local.save('session_exercises', parent, {
        created_at: at,
        session_id: id,
        exercise_id: exercise,
        position,
        plan_item_id: sketch.day ? `${sketch.day}-${exercise}` : null,
        skipped: false,
        set_type: 'weight_reps',
      });
      addSets(parent, at, sets);
    });
  };

  /** A day of the plan: three sets of 8–12 of every exercise. */
  const addPlanDay = (day: string, exercises: readonly string[]) =>
    exercises.forEach((exercise, position) =>
      local.save('plan_items', `${day}-${exercise}`, {
        created_at: 1,
        plan_day_id: day,
        exercise_id: exercise,
        position,
        set_type: 'weight_reps',
        sets: 3,
        reps_min: 8,
        reps_max: 12,
        rest_s: null,
        unilateral: null,
        warmup_sets: 0,
      }),
    );

  /** Kept in order, as the profile keeps them. */
  const weighIn = (date: string, kg: number) => {
    weighings.push({ date, grams: kg * 1000 });
    weighings.sort((a, b) => a.date.localeCompare(b.date));
  };

  return { ...phone, repository, keeper, addWorkout, addPlanDay, weighIn };
}
