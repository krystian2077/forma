import { createContext, useContext, type ReactNode } from 'react';

import type { Haptics } from '@/core/application/Haptics';

const noop = (): void => undefined;

/** Components stay usable, just silent, outside a provider (tests, previews). */
const silentHaptics: Haptics = {
  press: noop,
  selection: noop,
  setSaved: noop,
  record: noop,
  restEnd: noop,
  workoutEnd: noop,
  success: noop,
  timerEnd: noop,
  error: noop,
};

const HapticsContext = createContext<Haptics>(silentHaptics);

interface HapticsProviderProps {
  readonly haptics: Haptics;
  readonly children: ReactNode;
}

export const HapticsProvider = ({ haptics, children }: HapticsProviderProps) => (
  <HapticsContext value={haptics}>{children}</HapticsContext>
);

export const useHaptics = (): Haptics => useContext(HapticsContext);
