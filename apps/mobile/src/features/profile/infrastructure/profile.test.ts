import { profile } from '@/platform/db/schema/account';
import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';
import { bodyMeasurements } from '@/platform/db/schema/wellbeing';

import { ProfileStore } from '../application/ProfileStore';
import { createSqliteBodyWeight, createSqliteProfile } from './sqliteProfile';

const ROW = {
  created_at: 7,
  display_name: 'Ada',
  height_mm: null,
  birth_year: 1990,
  goal: null,
  weight_unit: 'kg',
  distance_unit: 'km',
  locale: 'pl',
  onboarding_step: 'name',
} as const;

function setUp() {
  const phone = createLocalDatabase();
  const store = new ProfileStore(createSqliteProfile(phone.local, 'user'));
  return { ...phone, store };
}

describe('the profile', () => {
  it('is not written before it came from the server', () => {
    const { store, db } = setUp();
    expect(store.view()).toBeNull();
    expect(store.change({ name: 'Ewa' })).toBe(false);
    expect(db.select().from(profile).all()).toEqual([]);
    expect(db.select().from(outbox).all()).toEqual([]);
  });

  it('is made once, under the id of the account', () => {
    const { store, db } = setUp();
    store.ensure('Ada', 7);
    store.ensure('Ewa', 9);
    expect(db.select().from(profile).all()).toMatchObject([
      { id: 'user', display_name: 'Ada', created_at: 7, onboarding_step: 'name', locale: 'pl' },
    ]);
    expect(db.select().from(outbox).all()).toHaveLength(1);
    expect(store.view()?.name).toBe('Ada');
  });

  it('changes only what was asked for', () => {
    const { store, local, db } = setUp();
    local.save('profile', 'p', ROW);
    expect(store.change({ name: ' Ewa ', heightMm: 1680 })).toBe(true);
    expect(store.view()).toEqual({
      name: 'Ewa',
      heightMm: 1680,
      goal: null,
      since: 7,
      onboardingStep: 'name',
    });
    store.change({ goal: 'strength', onboardingStep: 'done' });
    store.change({ goal: null });
    expect(db.select().from(profile).get()).toMatchObject({
      display_name: 'Ewa',
      birth_year: 1990,
      goal: null,
      onboarding_step: 'done',
      created_at: 7,
    });
  });

  it('tells about changes from elsewhere', () => {
    const { store, local } = setUp();
    const heard = jest.fn();
    const stop = store.subscribe(heard);
    local.save('profile', 'p', ROW);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(store.view()?.name).toBe('Ada');
    local.save('settings', 's', { created_at: 1, key: 'k', value: 1 });
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    store.change({ name: 'X' });
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe('body weight', () => {
  function weigh() {
    const phone = createLocalDatabase();
    let count = 0;
    const weight = createSqliteBodyWeight({
      local: phone.local,
      ids: { next: () => `w-${(count += 1)}` },
      now: () => 5,
    });
    return { ...phone, weight };
  }

  it('is one a day, in the order of days', () => {
    const { weight } = weigh();
    const heard = jest.fn();
    weight.subscribe(heard);
    weight.save('2026-11-30', 61_400);
    weight.save('2026-11-01', 62_000);
    weight.save('2026-11-30', 61_500);
    expect(weight.all()).toEqual([
      { date: '2026-11-01', grams: 62_000 },
      { date: '2026-11-30', grams: 61_500 },
    ]);
    expect(weight.all()).toBe(weight.all());
    expect(heard).toHaveBeenCalledTimes(3);
  });

  it('from Apple Health stays out of it', () => {
    const { weight, db } = weigh();
    db.insert(bodyMeasurements)
      .values({
        id: 'health',
        created_at: 1,
        updated_at: 1,
        version: 0,
        date: '2026-11-30',
        weight_g: 60_000,
        source: 'health_local',
      })
      .run();
    expect(weight.all()).toEqual([]);
    weight.save('2026-11-30', 61_000);
    expect(db.select().from(bodyMeasurements).all()).toHaveLength(2);
    expect(db.select().from(outbox).all()).toMatchObject([{ id: 'w-1' }]);
  });

  it('from Apple Health fills the days without one typed, with the module on', () => {
    const { local, db } = createLocalDatabase();
    let isOn = false;
    const weight = createSqliteBodyWeight({
      local,
      ids: { next: () => 'own' },
      now: () => 1,
      withHealth: () => isOn,
    });
    const scale = { created_at: 1, updated_at: 1, version: 0, source: 'health_local' as const };
    db.insert(bodyMeasurements)
      .values([
        { ...scale, id: 'h1', date: '2026-11-29', weight_g: 60_500 },
        { ...scale, id: 'h2', date: '2026-11-30', weight_g: 60_000 },
      ])
      .run();
    weight.save('2026-11-30', 61_000);
    expect(weight.all()).toEqual([{ date: '2026-11-30', grams: 61_000 }]);
    isOn = true;
    expect(weight.all()).toEqual([
      { date: '2026-11-29', grams: 60_500 },
      { date: '2026-11-30', grams: 61_000 },
    ]);
  });
});

describe('circumferences', () => {
  function weights() {
    const { local } = createLocalDatabase();
    let count = 0;
    return createSqliteBodyWeight({
      local,
      ids: { next: () => `m-${(count += 1)}` },
      now: () => 1,
    });
  }

  it('share the row of the day with the weight, and neither clears the other', () => {
    const store = weights();
    store.save('2026-12-01', 70_000);
    store.measure('2026-12-01', 'waist', 805);
    store.measure('2026-12-01', 'arm', 330);
    store.save('2026-12-01', 69_800);
    expect(store.all()).toEqual([{ date: '2026-12-01', grams: 69_800 }]);
    expect(store.circumferences()).toEqual([
      { date: '2026-12-01', part: 'arm', mm: 330 },
      { date: '2026-12-01', part: 'waist', mm: 805 },
    ]);
  });

  it('a day with a tape alone has no weight, and taking one back leaves the rest', () => {
    const store = weights();
    store.measure('2026-12-02', 'calf', 370);
    store.measure('2026-12-02', 'hips', 990);
    store.measure('2026-12-02', 'calf', null);
    expect(store.all()).toEqual([]);
    expect(store.circumferences()).toEqual([{ date: '2026-12-02', part: 'hips', mm: 990 }]);
  });
});
