import type { Clock } from '@/core/application/Clock';
import { LocalDate } from '@/core/domain/LocalDate';

import { dailyWeights } from '../domain/dailyWeights';
import type { AppleHealth, FinishedWorkout, HealthWeights } from './AppleHealth';

interface Flags {
  /** The module healthWeight. */
  readonly isOn: () => boolean;
  readonly savesWorkouts: () => boolean;
}

interface Dependencies {
  readonly health: AppleHealth;
  readonly weights: HealthWeights;
  readonly flags: Flags;
  readonly clock: Clock;
  readonly onCrash: (error: unknown) => void;
}

const DAYS_BACK = 365;

/** Weights in from Apple Health, workouts out to it; both only with the module on (R-203). */
export class HealthImport {
  private running: Promise<void> | null = null;

  constructor(private readonly deps: Dependencies) {}

  /** Safe to call often: on start, on coming back to the app and on turning the module on. */
  refresh(): Promise<void> {
    this.running ??= this.read().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  async saveWorkout(workout: FinishedWorkout): Promise<void> {
    const { flags, health, onCrash } = this.deps;
    if (!flags.isOn() || !flags.savesWorkouts() || !health.isAvailable()) return;
    try {
      if (await health.allow()) await health.saveWorkout(workout);
    } catch (error) {
      onCrash(error);
    }
  }

  private async read(): Promise<void> {
    const { flags, health, weights, clock, onCrash } = this.deps;
    if (!flags.isOn() || !health.isAvailable()) return;
    try {
      // Asked on the tap that turned the module on: the sheet of iOS answers that tap.
      if (!(await health.allow())) return;
      const since = LocalDate.fromInstant(clock.now()).plusDays(-DAYS_BACK);
      const samples = await health.weightsSince(new Date(`${since.toString()}T00:00:00`));
      weights.replace(since.toString(), dailyWeights(samples));
    } catch (error) {
      onCrash(error);
    }
  }
}
