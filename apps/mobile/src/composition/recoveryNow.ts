import type { Clock } from '@/core/application/Clock';
import { LocalDate } from '@/core/domain/LocalDate';
import type { SettingsStore } from '@/features/settings';
import { recoveryOf, type WorkoutRepository } from '@/features/workout';

interface Dependencies {
  readonly settings: SettingsStore;
  readonly clock: Clock;
  readonly workouts: Pick<WorkoutRepository, 'finishedSessions'>;
}

/** The only place that says whether the person has just come back: one answer for every part. */
export const recoveryNow =
  ({ settings, clock, workouts }: Dependencies) =>
  () =>
    settings.get('hints.returnAfterBreak')
      ? recoveryOf({
          today: LocalDate.fromInstant(clock.now()),
          sessions: workouts.finishedSessions(),
          chosen: settings.get('hints.recovery'),
        })
      : null;
