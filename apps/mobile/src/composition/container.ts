import type { Clock } from '@/core/application/Clock';
import type { Haptics } from '@/core/application/Haptics';
import { systemClock } from '@/platform/clock/systemClock';
import { createHaptics } from '@/platform/haptics/createHaptics';
import { expoHapticEngine } from '@/platform/haptics/expoHapticEngine';

export interface Container {
  readonly clock: Clock;
  readonly haptics: Haptics;
}

/** The only place where ports meet their adapters (docs/17 §2.3). */
export const createContainer = (): Container => ({
  clock: systemClock,
  haptics: createHaptics(expoHapticEngine),
});
