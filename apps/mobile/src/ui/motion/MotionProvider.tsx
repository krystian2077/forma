import { createContext, useContext, type ReactNode } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

export type MotionLevel = 'full' | 'calm' | 'none';

const MotionContext = createContext<MotionLevel>('full');

interface MotionProviderProps {
  readonly level: MotionLevel;
  readonly children: ReactNode;
}

/** The person's choice of animations. The system setting can only make it calmer. */
export const MotionProvider = ({ level, children }: MotionProviderProps) => (
  <MotionContext value={level}>{children}</MotionContext>
);

export function useMotion(): MotionLevel {
  const level = useContext(MotionContext);
  const isReduced = useReducedMotion();
  return level === 'full' && isReduced ? 'calm' : level;
}
