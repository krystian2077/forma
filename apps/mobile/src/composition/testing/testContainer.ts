import { START } from '@/features/workout/testing/setUpWorkout';

import type { Container } from '../container';

const silent = () => undefined;
export const container: Container = {
  clock: { now: () => new Date(START) },
  errors: { report: silent },
  haptics: {
    press: silent,
    selection: silent,
    setSaved: silent,
    record: silent,
    restEnd: silent,
    workoutEnd: silent,
    success: silent,
    timerEnd: silent,
    error: silent,
  },
};
