import type { Haptics } from '@/core/application/Haptics';

import type { HapticEngine } from './HapticEngine';

const RECORD_GAP_MS = 120;
const REST_END_GAP_MS = 150;

export type HapticEvent = keyof Haptics;

/** docs/10: everything is on from the start except the end of a workout. */
const isEnabledByDefault = (event: HapticEvent): boolean => event !== 'workoutEnd';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function playSequence(
  pulses: readonly (() => Promise<void>)[],
  gapMs: number,
): Promise<void> {
  for (const [index, pulse] of pulses.entries()) {
    if (index > 0) await wait(gapMs);
    await pulse();
  }
}

export function createHaptics(
  engine: HapticEngine,
  isEnabled: (event: HapticEvent) => boolean = isEnabledByDefault,
): Haptics {
  const pattern = (event: HapticEvent, play: () => Promise<void>) => (): void => {
    if (!isEnabled(event)) return;
    // A missing Taptic Engine must never break the interaction it accompanies.
    play().catch(() => undefined);
  };
  return {
    press: pattern('press', () => engine.light()),
    selection: pattern('selection', () => engine.selection()),
    setSaved: pattern('setSaved', () => engine.medium()),
    record: pattern('record', () => playSequence([engine.heavy, engine.medium], RECORD_GAP_MS)),
    restEnd: pattern('restEnd', () =>
      playSequence([engine.success, engine.success, engine.success], REST_END_GAP_MS),
    ),
    workoutEnd: pattern('workoutEnd', () => engine.success()),
    error: pattern('error', () => engine.warning()),
  };
}
