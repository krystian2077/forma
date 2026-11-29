import { createId } from '@/core/domain/Id';
import { Reps } from '@/core/domain/Reps';
import { Weight } from '@/core/domain/Weight';
import type { sets } from '@/platform/db/schema/training';

import type { StoredSet } from '../application/workout';
import type { SessionExerciseId, SetEntry, SetId } from '../domain/Session';
import type { Side, SideValues } from '../domain/setDraft';

export type SetRow = typeof sets.$inferSelect;

interface Building {
  readonly isWarmup: boolean;
  readonly position: number;
  readonly completedAt: Date;
  readonly values: Partial<Record<Side, SideValues>>;
  readonly ids: Partial<Record<Side, SetId>>;
}

/** Two records, left and right, are one set of an exercise done one side at a time. */
export function toStoredSets(rows: readonly SetRow[]): StoredSet[] {
  const found = new Map<string, Building>();
  for (const row of rows) {
    const key = `${row.is_warmup} ${row.position}`;
    const set = found.get(key) ?? {
      isWarmup: row.is_warmup,
      position: row.position,
      completedAt: new Date(row.completed_at),
      values: {},
      ids: {},
    };
    set.values[row.side] = { grams: row.weight_g, reps: row.reps ?? 0 };
    set.ids[row.side] = createId(row.id);
    found.set(key, set);
  }
  return [...found.values()];
}

function valueOf<T>(result: { ok: true; value: T } | { ok: false; error: string }): T {
  if (!result.ok) throw new Error(`The keypad let through: ${result.error}`);
  return result.value;
}

export function toEntries(exercise: SessionExerciseId, set: StoredSet): SetEntry[] {
  const { values, ids, position, isWarmup, completedAt } = set;
  return (Object.keys(values) as Side[]).flatMap((side) => {
    const one = values[side];
    const id = ids[side];
    if (!one || !id) return [];
    const weight = one.grams === null ? null : valueOf(Weight.fromGrams(one.grams));
    const reps = valueOf(Reps.of(one.reps));
    const entry = { id, sessionExerciseId: exercise, position, side, isWarmup };
    return [{ ...entry, weight, addedWeight: null, reps, completedAt }];
  });
}
