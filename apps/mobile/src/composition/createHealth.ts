import type { Clock } from '@/core/application/Clock';
import { createSqliteHealthWeights, HealthImport, type AppleHealth } from '@/features/health';
import type { SettingsStore } from '@/features/settings';
import type { SessionRepository } from '@/features/workout';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';

type SessionId = Parameters<SessionRepository['find']>[0];

interface Dependencies {
  readonly local: LocalDatabase;
  readonly settings: SettingsStore;
  readonly clock: Clock;
  readonly health?: AppleHealth;
  readonly sessions: Pick<SessionRepository, 'find'>;
  readonly onCrash: (error: unknown) => void;
}

/** A phone without Health (tests, the preview in the browser) simply has none. */
export const noHealth: AppleHealth = {
  isAvailable: () => false,
  allow: async () => false,
  weightsSince: async () => [],
  saveWorkout: async () => undefined,
};

/** The module healthWeight: its weights fill the chart, its workouts go to Health (R-203). */
export function createHealth({ local, settings, clock, sessions, onCrash, ...deps }: Dependencies) {
  const isOn = () => settings.getFlag('modules.healthWeight') ?? false;
  const importer = new HealthImport({
    health: deps.health ?? noHealth,
    weights: createSqliteHealthWeights({ local, now: () => clock.now().getTime() }),
    flags: { isOn, savesWorkouts: () => settings.get('health.saveWorkouts') },
    clock,
    onCrash,
  });
  let was = isOn();
  const stop = settings.subscribe(() => {
    if (isOn() === was) return;
    was = isOn();
    // Off hides the days of Health at once; their rows wait for the module to come back.
    if (was) void importer.refresh();
    else local.transaction(() => local.touch('body_measurements'));
  });
  return {
    withHealth: isOn,
    refresh: () => void importer.refresh(),
    /** Right after the end: now is when it ended. */
    onFinished(sessionId: SessionId) {
      const start = sessions.find(sessionId)?.startedAt;
      if (start) void importer.saveWorkout({ start, end: clock.now() });
    },
    close: stop,
  };
}
