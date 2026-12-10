import { createContext, useContext, type ReactNode } from 'react';
import { ReduceMotion, ReducedMotionConfig, useReducedMotion } from 'react-native-reanimated';

export type MotionLevel = 'full' | 'calm' | 'none';

const MotionContext = createContext<MotionLevel>('full');

interface MotionProviderProps {
  readonly level: MotionLevel;
  readonly children: ReactNode;
}

/** The person's choice of animations. The system setting can only make it calmer. */
export const MotionProvider = ({ level, children }: MotionProviderProps) => (
  <MotionContext value={level}>
    {/* "Bez" reaches every Reanimated animation, also those that do not ask (docs/10). */}
    <ReducedMotionConfig mode={level === 'none' ? ReduceMotion.Always : ReduceMotion.System} />
    {children}
  </MotionContext>
);

export function useMotion(): MotionLevel {
  const level = useContext(MotionContext);
  const isReduced = useReducedMotion();
  return level === 'full' && isReduced ? 'calm' : level;
}
