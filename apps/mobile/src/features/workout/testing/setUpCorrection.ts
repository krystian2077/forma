import { sets } from '@/platform/db/schema/training';

import { CorrectionStore } from '../application/CorrectionStore';
import type { Key } from '../domain/setDraft';
import { createSqliteCorrection } from '../infrastructure/sqliteCorrection';
import { MINUTE, started } from './setUpWorkout';

const ITEMS = [
  { key: 'pulldown', shortName: 'Lat pulldown', sets: 2 },
  { key: 'split', isUnilateral: true, sets: 1 },
  { key: 'plank', setType: 'time' as const, sets: 1 },
];

export function setUpCorrection() {
  const world = started(ITEMS);
  world.save('45', '12');
  world.save('45', '11');
  world.store.go(1);
  world.save('20', '10');
  world.save('22,5', '9');
  world.advance(47 * MINUTE);
  world.store.finish();
  let count = 0;
  const onCorrected = jest.fn();
  const ids = { next: () => `new-${(count += 1)}` };
  const store = new CorrectionStore({
    repository: createSqliteCorrection(world.local, ids),
    ids,
    onCorrected,
  });
  const id = world.session()?.id ?? '';
  const typeIn = (text: string) => [...text].forEach((key) => store.press(key as Key));
  const exercise = (index: number) => {
    const found = store.view()?.exercises[index];
    if (!found) throw new Error(`No exercise ${index}`);
    return found;
  };
  const touch = (index: number, set: number, cell: 'both.kg' | 'both.reps' | 'left.kg') =>
    store.touch({ exercise: exercise(index).key, set: exercise(index).sets[set]?.key ?? '', cell });
  const alive = () =>
    world.db
      .select()
      .from(sets)
      .all()
      .filter(({ deleted_at }) => deleted_at === null)
      .map(({ side, weight_g, reps }) => `${side} ${(weight_g ?? 0) / 1000}×${reps}`);
  const open = () => {
    world.advance(1000);
    expect(store.open(id)).toBe(true);
  };
  return { ...world, correction: store, onCorrected, id, typeIn, exercise, touch, alive, open };
}
