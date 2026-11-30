import { duration, spacing } from '@forma/design';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useContainer } from '@/composition/ContainerProvider';
import { formatClockShort } from '@/platform/format/format';
import { makeStyles, Ring, Text, TextButton, useHaptics, useMotion } from '@/ui';

import { useWorkout, useWorkoutStore } from './WorkoutContext';

const RING = 160;
const RING_WIDTH = 12;
const SECOND = 1000;
const TICK_MS = 250;
const DEFAULT_S = 30;
const MORE_S = 15;

/** Seconds since the set began; the clock of the phone counts, not this component. */
function usePassed(start: number): number {
  const { clock } = useContainer();
  const read = () => Math.max(0, Math.floor((clock.now().getTime() - start) / SECOND));
  const [passed, setPassed] = useState(read);
  useEffect(() => {
    const timer = setInterval(
      () => setPassed(Math.max(0, Math.floor((clock.now().getTime() - start) / SECOND))),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [clock, start]);
  return passed;
}

function Clock({ start, target }: { readonly start: number; readonly target: number }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const isFull = useMotion() === 'full';
  const store = useWorkoutStore();
  const passed = usePassed(start);
  const [more, setMore] = useState(0);
  const goal = target + more;
  const isOver = passed >= goal;
  useEffect(() => {
    if (isOver) haptics.restEnd();
  }, [isOver, haptics]);
  const label = t('workout.timed.goal', { time: formatClockShort(goal) });
  return (
    <Animated.View
      {...(isFull ? { entering: FadeIn.duration(duration.fast), exiting: FadeOut } : {})}
      style={styles.clock}
    >
      <View>
        <Ring
          diameter={RING}
          thickness={RING_WIDTH}
          progress={passed / goal}
          accessibilityLabel={`${formatClockShort(passed)}, ${label}`}
        />
        <View style={styles.inside} accessibilityElementsHidden>
          <Text variant="title1" maxFontSizeMultiplier={1.2}>
            {formatClockShort(passed)}
          </Text>
          <Text variant="footnote" color="textSecondary" maxFontSizeMultiplier={1.2}>
            {label}
          </Text>
        </View>
      </View>
      <View style={styles.buttons}>
        <TextButton
          label={t('workout.timed.more', { count: MORE_S })}
          onPress={() => setMore((now) => now + MORE_S)}
        />
        <TextButton label={t('workout.cancel')} onPress={store.kinds.forgetTiming} />
      </View>
    </Animated.View>
  );
}

/** SeriaCzas: a ring that fills until the goal; one may hold longer. */
export function TimedSet() {
  const start = useWorkout((view) => view?.timing ?? null);
  const target = useWorkout((view) => view?.exercise.seconds ?? null);
  return start === null ? null : <Clock key={start} start={start} target={target ?? DEFAULT_S} />;
}

const useStyles = makeStyles(() => ({
  clock: { alignItems: 'center', marginTop: spacing.x14, gap: spacing.x4 },
  buttons: { flexDirection: 'row', gap: spacing.x24 },
  inside: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
