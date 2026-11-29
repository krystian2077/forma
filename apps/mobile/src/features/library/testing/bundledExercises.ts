import bundled from '@/platform/content/bundled.json';

import type { Exercise } from '../domain/Exercise';
import { toExercise, type ExerciseData } from '../infrastructure/toExercise';

export const bundledExercises = (): Exercise[] =>
  bundled.exercises.map(({ id, data }) => toExercise(id, data as unknown as ExerciseData));
