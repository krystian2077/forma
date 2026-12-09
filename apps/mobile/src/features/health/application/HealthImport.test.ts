import type { DailyWeight, HealthWeight } from '../domain/dailyWeights';
import type { AppleHealth, FinishedWorkout, HealthWeights } from './AppleHealth';
import { HealthImport } from './HealthImport';

function fakeHealth(samples: readonly HealthWeight[] = []) {
  const saved: FinishedWorkout[] = [];
  const asked = { count: 0 };
  const health: AppleHealth = {
    isAvailable: () => true,
    allow: async () => {
      asked.count += 1;
      return true;
    },
    weightsSince: async (since) => samples.filter(({ at }) => at >= since),
    saveWorkout: async (workout) => void saved.push(workout),
  };
  return { health, saved, asked };
}

function setUp(samples: readonly HealthWeight[], flags = { isOn: true, savesWorkouts: true }) {
  const fake = fakeHealth(samples);
  const kept: { since: string; days: readonly DailyWeight[] }[] = [];
  const weights: HealthWeights = { replace: (since, days) => void kept.push({ since, days }) };
  const crashes: unknown[] = [];
  const health = new HealthImport({
    health: fake.health,
    weights,
    flags: { isOn: () => flags.isOn, savesWorkouts: () => flags.savesWorkouts },
    clock: { now: () => new Date('2026-12-09T12:00:00') },
    onCrash: (error) => void crashes.push(error),
  });
  return { ...fake, kept, health, flags, crashes };
}

const morning = { at: new Date('2026-12-08T07:00:00'), kg: 61.4 };

describe('weights from Apple Health', () => {
  it('fill the last year of this phone', async () => {
    const { health, kept } = setUp([morning]);
    await health.refresh();
    expect(kept).toEqual([{ since: '2025-12-09', days: [{ date: '2026-12-08', grams: 61_400 }] }]);
  });

  it('are not read, and not asked for, with the module off', async () => {
    const { health, kept, asked, flags } = setUp([morning]);
    flags.isOn = false;
    await health.refresh();
    expect(kept).toEqual([]);
    expect(asked.count).toBe(0);
  });

  it('are read once for two calls at the same time', async () => {
    const { health, kept } = setUp([morning]);
    await Promise.all([health.refresh(), health.refresh()]);
    expect(kept).toHaveLength(1);
  });

  it('never break the app when Health fails', async () => {
    const crashes: unknown[] = [];
    const broken = new HealthImport({
      health: {
        isAvailable: () => true,
        allow: async () => Promise.reject(new Error('no entitlement')),
        weightsSince: async () => [],
        saveWorkout: async () => undefined,
      },
      weights: { replace: () => undefined },
      flags: { isOn: () => true, savesWorkouts: () => true },
      clock: { now: () => new Date() },
      onCrash: (error) => void crashes.push(error),
    });
    await broken.refresh();
    expect(crashes).toHaveLength(1);
  });
});

describe('a finished workout', () => {
  const workout = { start: new Date('2026-12-09T10:00:00'), end: new Date('2026-12-09T11:00:00') };

  it('goes to Apple Health as strength training when the person wants it', async () => {
    const { health, saved } = setUp([]);
    await health.saveWorkout(workout);
    expect(saved).toEqual([workout]);
  });

  it('stays out of Health otherwise', async () => {
    const { health, saved, flags } = setUp([]);
    flags.savesWorkouts = false;
    await health.saveWorkout(workout);
    flags.savesWorkouts = true;
    flags.isOn = false;
    await health.saveWorkout(workout);
    expect(saved).toEqual([]);
  });
});
