import { createId } from '@/core/domain/Id';
import { Reps } from '@/core/domain/Reps';
import { reserveOf, rpeOf, type Reserve } from '@/core/domain/Reserve';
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
  reserve: Reserve | null;
}

function valuesOf(row: SetRow): SideValues {
  const { weight_g, added_weight_g: added, assist_g: assist, duration_s, distance_m } = row;
  const reps = row.reps ?? 0;
  if (duration_s !== null && row.reps === null) {
    const meters = distance_m === null ? {} : { meters: distance_m };
    return { grams: null, reps, seconds: duration_s, ...meters };
  }
  if (added !== null) return { grams: added, reps, load: 'added' };
  if (assist !== null) return { grams: assist, reps, load: 'band' };
  return { grams: weight_g, reps };
}

/** After everything there is; the other side of a set that had to move finds it there. */
function freePosition(
  rows: readonly SetRow[],
  found: ReadonlyMap<string, Building>,
  row: SetRow,
): number {
  const same = rows.filter(({ is_warmup }) => is_warmup === row.is_warmup);
  let position = Math.max(...same.map((one) => one.position)) + 1;
  while (found.get(`${row.is_warmup} ${position}`)?.ids[row.side]) position += 1;
  return position;
}

/**
 * Two records, left and right, are one set of an exercise done one side at a time. Two records of
 * the same side in the same place come from two devices: both were done, so both are shown.
 */
export function toStoredSets(rows: readonly SetRow[]): StoredSet[] {
  const found = new Map<string, Building>();
  for (const row of rows) {
    let { position } = row;
    const keyOf = () => `${row.is_warmup} ${position}`;
    if (found.get(keyOf())?.ids[row.side]) position = freePosition(rows, found, row);
    const key = keyOf();
    const set = found.get(key) ?? {
      isWarmup: row.is_warmup,
      position,
      completedAt: new Date(row.completed_at),
      values: {},
      ids: {},
      reserve: null,
    };
    set.values[row.side] = valuesOf(row);
    set.ids[row.side] = createId(row.id);
    set.reserve ??= reserveOf(row.rpe);
    found.set(key, set);
  }
  // Without an answer there is no field at all, as before it could be given.
  return [...found.values()].map(({ reserve, ...set }) =>
    reserve === null ? set : { ...set, reserve },
  );
}

function valueOf<T>(result: { ok: true; value: T } | { ok: false; error: string }): T {
  if (!result.ok) throw new Error(`The keypad let through: ${result.error}`);
  return result.value;
}

type Measures = Pick<
  SetEntry,
  'weight' | 'addedWeight' | 'assistance' | 'reps' | 'seconds' | 'meters'
>;

function measuresOf({ grams, reps, load, seconds, meters }: SideValues): Measures {
  const none = { weight: null, addedWeight: null, reps: null };
  if (seconds !== undefined) return { ...none, seconds, meters: meters ?? null };
  const weight = grams === null ? null : valueOf(Weight.fromGrams(grams));
  const count = { ...none, reps: valueOf(Reps.of(reps)) };
  if (load === 'added') return { ...count, addedWeight: weight };
  return load === 'band' ? { ...count, assistance: weight } : { ...count, weight };
}

export function toEntries(exercise: SessionExerciseId, set: StoredSet): SetEntry[] {
  const { values, ids, position, isWarmup, completedAt, reserve } = set;
  const rpe = reserve == null ? null : rpeOf(reserve);
  return (Object.keys(values) as Side[]).flatMap((side) => {
    const one = values[side];
    const id = ids[side];
    if (!one || !id) return [];
    const entry = { id, sessionExerciseId: exercise, position, side, isWarmup, completedAt, rpe };
    return [{ ...entry, ...measuresOf(one) }];
  });
}
