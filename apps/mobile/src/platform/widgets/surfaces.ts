import { Platform } from 'react-native';

import type * as NativeWidgets from './native';
import type { TodayProps } from './TodayWidget';
import type { WorkoutActivityProps } from './WorkoutActivity';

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

type Native = typeof NativeWidgets;
type Activity = ReturnType<Native['workoutActivity']['start']>;

/**
 * Loaded lazily: the library asks for its native part as soon as it is imported, and Expo Go has none.
 * There, and in the preview, every call does nothing.
 */
function createSurfaces(): Surfaces {
  let native: Native | null = null;
  let current: Activity | null = null;
  let today: TodayProps | null = null;
  let workout: Workout | null = null;
  let restEndsAt: number | null = null;
  const show = () => {
    if (!native) return;
    const { workoutActivity } = native;
    if (!workout) {
      const ending = current;
      current = null;
      if (ending) quietly(() => ending.end('immediate'));
      return;
    }
    const props = { ...workout, restEndsAt };
    const running = current;
    if (running) quietly(() => running.update(props));
    else quietly(() => (current = workoutActivity.start(props, 'forma://workout/session')));
  };
  const showToday = () => {
    const loaded = native;
    const props = today;
    if (loaded && props) quietly(() => loaded.todayWidget.updateSnapshot(props));
  };
  if (Platform.OS === 'ios') {
    import('./native')
      .then((loaded) => {
        native = loaded;
        showToday();
        show();
      })
      .catch(() => undefined);
  }
  return {
    today(props) {
      today = props;
      showToday();
    },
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
