import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';
import type { Exercise } from '@/features/library';

import { createPlan } from './createPlan';

jest.mock('expo-crypto', () => ({}));

const exercise = {
  id: 'id',
  key: 'lat_pulldown',
  shortName: 'Lat pulldown',
  equipment: 'cable',
  equipmentDetail: null,
  setType: 'weight_reps',
  isUnilateral: false,
} as unknown as Exercise;

function setUp() {
  const { local } = createLocalDatabase();
  let announce = () => undefined as void;
  const catalog = {
    all: () => [exercise],
    find: (id: string) => (id === 'id' ? exercise : null),
    substitutesOf: () => [],
    subscribe: (listener: () => void) => {
      announce = listener;
      return () => undefined;
    },
  };
  const clock = { now: () => new Date(0) };
  const plan = createPlan({ local, catalog, ids: { next: () => 'new' }, clock });
  return { local, plan, announce: () => announce() };
}

describe('the plan of an account', () => {
  it('knows the library', () => {
    const { exercises } = setUp().plan;
    expect(exercises.find('id')).toMatchObject({ name: 'Lat pulldown', equipment: 'cable' });
    expect(exercises.find('nothing')).toBeNull();
    expect(exercises.byKey('lat_pulldown')?.id).toBe('id');
    expect(exercises.byKey('nothing')).toBeNull();
  });

  it('is read again when the library or the plan changes, and for nothing else', () => {
    const { local, plan, announce } = setUp();
    const heard = jest.fn();
    plan.store.subscribe(heard);
    announce();
    expect(heard).toHaveBeenCalledTimes(1);
    local.save('plans', 'p', { created_at: 1, name: 'P', source: 'own', status: 'active' });
    expect(heard).toHaveBeenCalledTimes(2);
    local.remove('sets', 'nothing');
    local.save('settings', 's', { created_at: 1, key: 'k', value: true });
    expect(heard).toHaveBeenCalledTimes(2);
  });
});
