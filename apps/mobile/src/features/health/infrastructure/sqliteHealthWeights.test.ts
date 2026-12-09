import { bodyMeasurements } from '@/platform/db/schema/wellbeing';
import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { createSqliteHealthWeights } from './sqliteHealthWeights';

function setUp() {
  const { local, db } = createLocalDatabase();
  const heard = jest.fn();
  local.subscribe((tables) => tables.has('body_measurements') && heard());
  return { local, db, heard, weights: createSqliteHealthWeights({ local, now: () => 5 }) };
}

const healthRows = (db: ReturnType<typeof setUp>['db']) =>
  db
    .select({ date: bodyMeasurements.date, grams: bodyMeasurements.weight_g })
    .from(bodyMeasurements)
    .all();

describe('weights from Apple Health on this phone', () => {
  it('are kept apart from the measurements of the person and never sent', () => {
    const { db, weights, heard, local } = setUp();
    local.save('body_measurements', 'own', {
      created_at: 1,
      date: '2026-12-01',
      weight_g: 62_000,
      waist_mm: null,
      chest_mm: null,
      belly_mm: null,
      hips_mm: null,
      arm_mm: null,
      thigh_mm: null,
      calf_mm: null,
      source: 'manual',
    });
    weights.replace('2026-11-01', [{ date: '2026-12-01', grams: 61_000 }]);
    expect(healthRows(db)).toHaveLength(2);
    expect(db.select({ id: outbox.id }).from(outbox).all()).toEqual([{ id: 'own' }]);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('follow Apple Health: a day corrected or deleted there changes here', () => {
    const { db, weights } = setUp();
    weights.replace('2026-11-01', [
      { date: '2026-10-20', grams: 63_000 },
      { date: '2026-11-02', grams: 62_000 },
      { date: '2026-11-03', grams: 61_900 },
    ]);
    weights.replace('2026-11-01', [{ date: '2026-11-02', grams: 61_800 }]);
    expect(healthRows(db)).toEqual([
      { date: '2026-10-20', grams: 63_000 },
      { date: '2026-11-02', grams: 61_800 },
    ]);
  });
});
