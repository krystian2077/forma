import type { Clock } from '@/core/application/Clock';
import { LocalDate } from '@/core/domain/LocalDate';
import type { ProposalStore } from '@/features/proposals';
import type { SettingsStore } from '@/features/settings';
import {
  lighterFor,
  recoveryOf,
  type LighterWeekMode,
  type WorkoutRepository,
} from '@/features/workout';

export type { LighterWeekMode };

interface Dependencies {
  readonly settings: SettingsStore;
  readonly clock: Clock;
  readonly workouts: Pick<WorkoutRepository, 'finishedSessions'>;
}

/**
 * The one place that says which mode the app is in (R-143): normal, coming back after a break, or
 * a lighter week. Every part reads the same answer.
 */
export function recoveryNow({ settings, clock, workouts }: Dependencies) {
  const recovery = () =>
    settings.get('hints.returnAfterBreak')
      ? recoveryOf({
          today: LocalDate.fromInstant(clock.now()),
          sessions: workouts.finishedSessions(),
          chosen: settings.get('hints.recovery'),
        })
      : null;
  return {
    recovery,
    /** Just back, and the weights really are lighter (R-162). */
    isReturning: () => (recovery()?.percent ?? 0) > 0,
    /** Percent lighter after a break, for the weights of that last day. */
    lighterBy: (lastDay: LocalDate | null) => {
      const now = recovery();
      return now ? lighterFor(now, lastDay) : 0;
    },
  };
}

interface LighterDependencies {
  readonly proposals: Pick<ProposalStore, 'isLighterWeek' | 'endLighterWeek' | 'subscribe'>;
  readonly settings: Pick<SettingsStore, 'getFlag' | 'subscribe'>;
  readonly isReturning: () => boolean;
}

/**
 * A lighter week the person accepted. Coming back wins, and the week belongs to Inteligentny plan:
 * without the module the plan is whole again.
 */
export const lighterWeekNow = ({
  proposals,
  settings,
  isReturning,
}: LighterDependencies): LighterWeekMode => ({
  isNow: () =>
    (settings.getFlag('modules.smartPlan') ?? false) && !isReturning() && proposals.isLighterWeek(),
  subscribe(listener) {
    const stops = [proposals.subscribe(listener), settings.subscribe(listener)];
    return () => stops.forEach((stop) => stop());
  },
  end: () => proposals.endLighterWeek(),
});
