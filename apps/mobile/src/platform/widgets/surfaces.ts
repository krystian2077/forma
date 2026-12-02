import { Platform } from 'react-native';

import { todayWidget, type TodayProps } from './TodayWidget';
import { workoutActivity, type WorkoutActivityProps } from './WorkoutActivity';

type Workout = Omit<WorkoutActivityProps, 'restEndsAt'>;

interface Surfaces {
  today(props: TodayProps): void;
  workout(props: Workout | null): void;
  rest(endsAt: number | null): void;
}

/** A phone without widgets (the preview, the tests) shows nothing and fails at nothing. */
const quietly = (work: () => unknown) => {
  try {
    const result = work();
    if (result instanceof Promise) result.catch(() => undefined);
  } catch {
    // The widget is a guest: its failure must never reach the workout.
  }
};

function createSurfaces(): Surfaces {
  if (Platform.OS !== 'ios')
    return { today: () => undefined, workout: () => undefined, rest: () => undefined };
  let current: ReturnType<typeof workoutActivity.start> | null = null;
  let workout: Workout | null = null;
  let restEndsAt: number | null = null;
  const show = () => {
    if (!workout) {
      const ending = current;
      current = null;
      if (ending) quietly(() => ending.end('immediate'));
      return;
    }
    const props = { ...workout, restEndsAt };
    if (current) {
      const running = current;
      quietly(() => running.update(props));
    } else quietly(() => (current = workoutActivity.start(props, 'forma://workout/session')));
  };
  return {
    today: (props) => quietly(() => todayWidget.updateSnapshot(props)),
    workout(props) {
      workout = props;
      if (!props) restEndsAt = null;
      show();
    },
    rest(endsAt) {
      restEndsAt = endsAt;
      if (workout) show();
    },
  };
}

/** The widget of today and the Live Activity of a workout, fed by the app (docs/13, Session 12). */
export const surfaces = createSurfaces();
