import type { Muscle } from '@/core/domain/Muscle';

export interface MuscleChoice {
  readonly main: readonly Muscle[];
  readonly helping: readonly Muscle[];
}

/** One touch makes the muscle a main one, the second a helping one, the third neither. */
export function touchMuscle({ main, helping }: MuscleChoice, muscle: Muscle): MuscleChoice {
  const without = (muscles: readonly Muscle[]) => muscles.filter((one) => one !== muscle);
  if (main.includes(muscle)) return { main: without(main), helping: [...without(helping), muscle] };
  if (helping.includes(muscle)) return { main, helping: without(helping) };
  return { main: [...main, muscle], helping };
}
