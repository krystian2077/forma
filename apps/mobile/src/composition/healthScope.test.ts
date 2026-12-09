import type { AppleHealth } from '@/features/health';
import { signedIn } from '@/features/account/testing/fakes';

import { createSqliteSettingsRepository, SettingsStore } from '@/features/settings';
import { createSqliteSessionRepository, WorkoutStore } from '@/features/workout';
import { setUp as setUpWorkout } from '@/features/workout/testing/setUpWorkout';

import { createHealth } from './createHealth';
import { ADA, setUpScopes } from './testing/setUpScopes';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

const fakeHealth = (asked: string[] = []): AppleHealth => ({
  isAvailable: () => true,
  allow: async () => {
    asked.push('allow');
    return true;
  },
  // The clock of the scopes stands at the beginning of 1970.
  weightsSince: async () => [{ at: new Date(500), kg: 61.4 }],
  saveWorkout: async () => undefined,
});

function setUp() {
  const asked: string[] = [];
  const world = setUpScopes({ health: fakeHealth(asked) });
  world.session.start(signedIn(ADA));
  world.active.start();
  const scope = world.active.current();
  if (!scope) throw new Error('signed in');
  return { ...world, scope, asked };
}

describe('Apple Health on this phone', () => {
  it('is not touched until the module is turned on, then fills the weight chart', async () => {
    const { scope, asked } = setUp();
    await settle();
    expect(asked).toEqual([]);
    expect(scope.bodyWeight.all()).toEqual([]);
    scope.settings.setFlag('modules.healthWeight', true);
    await settle();
    expect(scope.bodyWeight.all()).toEqual([{ date: '1970-01-01', grams: 61_400 }]);
    scope.settings.setFlag('modules.healthWeight', false);
    expect(scope.bodyWeight.all()).toEqual([]);
  });

  it('gets a finished workout as strength training, from its start to its end', async () => {
    const world = setUpWorkout();
    const saved: { start: Date; end: Date }[] = [];
    let minute = 0;
    const clock = { now: () => new Date(2026, 11, 9, 18, minute) };
    const settings = new SettingsStore(
      createSqliteSettingsRepository({ local: world.local, userId: ADA, clock }),
    );
    const health = createHealth({
      local: world.local,
      settings,
      clock,
      sessions: createSqliteSessionRepository(world.local),
      health: { ...fakeHealth(), saveWorkout: async (workout) => void saved.push(workout) },
      onCrash: (error) => {
        throw error;
      },
    });
    const workout = new WorkoutStore({
      repository: world.repository,
      clock,
      ids: { next: () => `id-${(minute += 1)}` },
      defer: (work) => work(),
      onFinished: (id) => health.onFinished(id),
    });
    settings.setFlag('modules.healthWeight', true);
    workout.start('day');
    world.save('45', '12', workout);
    minute = 50;
    workout.finish();
    await settle();
    expect(saved).toEqual([
      { start: new Date(2026, 11, 9, 18, 0), end: new Date(2026, 11, 9, 18, 50) },
    ]);
  });
});
