import { layout, radius, spacing } from '@forma/design';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Duration } from '@/core/domain/Duration';
import { useSettings } from '@/features/settings';
import { useWorkout, useWorkoutStore, type WorkoutStore } from '@/features/workout';
import { restOf } from '@/core/domain/Rest';
import { formatDuration } from '@/platform/format/format';
import { phoneTimers } from '@/platform/timers/phoneTimers';
import {
  Card,
  CircleButton,
  Glass,
  makeStyles,
  Ring,
  SecondaryButton,
  Text,
  Touchable,
  useHaptics,
  useMotion,
} from '@/ui';

import { RestTimer } from './RestTimer';
import { surfaces } from '@/platform/widgets/surfaces';

import { alarmFor } from './restAlarm';

const DIAMETER = 264;
const THICKNESS = 12;
const MORE_SECONDS = 30;
const TICK_MS = 250;

const timeText = (seconds: number): string => {
  const duration = Duration.fromSeconds(seconds);
  return duration.ok ? formatDuration(duration.value) : '';
};

/** One for a workout store, so folding the workout for a moment does not lose the rest. */
const timers = new WeakMap<WorkoutStore, RestTimer>();

function timerOf(
  store: WorkoutStore,
  haptics: ReturnType<typeof useHaptics>,
  settings: ReturnType<typeof useSettings>,
): RestTimer {
  const known = timers.get(store);
  if (known) return known;
  const timer = new RestTimer({
    now: () => Date.now(),
    after: (milliseconds, work) => phoneTimers.after(milliseconds, work),
    onEnd: () => {
      // In the background the vibration would be lost; a notification rings there, if asked for.
      if (AppState.currentState === 'active' && store.view()) haptics.restEnd();
    },
  });
  timers.set(store, timer);
  // With the store, not with the screen: a workout that ends unseen takes its rest along.
  store.subscribe(() => {
    if (!store.view()) timer.skip();
  });
  timer.subscribe(() => {
    const endsAt = timer.view()?.endsAt ?? null;
    alarmFor(endsAt, store, settings);
    surfaces.rest(endsAt);
  });
  return timer;
}

/** Starts with every working set. */
function useRestTimer(): RestTimer {
  const haptics = useHaptics();
  const store = useWorkoutStore();
  const settings = useSettings();
  const [timer] = useState(() => timerOf(store, haptics, settings));
  useEffect(
    () =>
      store.onSaved(({ isWarmup, isExerciseDone, rest, isCompound, isRoundOpen }) => {
        const isOver = isExerciseDone && store.next() === null;
        const isRest = !isWarmup && !isOver && !isRoundOpen;
        const setting = settings.get('training.restDefault');
        if (isRest) timer.start(restOf({ planned: rest, setting, isCompound }));
      }),
    [store, settings, timer],
  );
  return timer;
}

/** Seconds left. Ticks four times a second, so that no second is skipped or shown twice. */
function useRemaining(timer: RestTimer): number {
  const [remaining, setRemaining] = useState(() => timer.remaining());
  useEffect(() => {
    const tick = setInterval(() => setRemaining(timer.remaining()), TICK_MS);
    return () => clearInterval(tick);
  }, [timer]);
  return remaining;
}

function useNextText(): string {
  const { t } = useTranslation();
  return useWorkout((view) => {
    const row = view?.rows.find(({ state }) => state === 'active');
    if (!view || !row) return view?.nextName ?? '';
    return t('workout.rest.next', { name: view.exercise.name, number: row.label });
  });
}

interface RestProps {
  readonly timer: RestTimer;
  readonly total: number;
}

/**
 * The ring runs down at an even pace from where it is now, set again only when the end moves
 * (+15 s). Without animations it steps with the seconds instead.
 */
function useRingRun(timer: RestTimer, total: number, remaining: number) {
  const isStill = useMotion() === 'none';
  const endsAt = timer.view()?.endsAt;
  const run = useMemo(() => {
    const ms = timer.msLeft();
    return { progress: total > 0 ? ms / (total * 1000) : 0, runsOutIn: ms };
    // The end of the rest is what starts a new run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer, total, endsAt]);
  return isStill ? { progress: total > 0 ? remaining / total : 0 } : run;
}

function OpenRest({ timer, total }: RestProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  const remaining = useRemaining(timer);
  const next = useNextText();
  const ring = useRingRun(timer, total, remaining);
  const label = t('workout.rest.left', { time: timeText(remaining) });
  return (
    <Animated.View
      entering={FadeIn}
      exiting={FadeOut}
      accessibilityViewIsModal
      style={[styles.screen, { paddingTop: top }]}
    >
      <View style={styles.bar}>
        <CircleButton
          symbol="chevron.down"
          accessibilityLabel={t('workout.rest.fold')}
          onPress={() => timer.setOpen(false)}
        />
        <Text variant="subheadStrong" accessibilityRole="header">
          {t('workout.rest.title')}
        </Text>
        <View style={styles.balance} />
      </View>
      <View style={styles.ring}>
        <Ring diameter={DIAMETER} thickness={THICKNESS} {...ring} accessibilityLabel={label} />
        <View style={styles.time} pointerEvents="none" accessibilityElementsHidden>
          <Text variant="timer">{timeText(remaining)}</Text>
          <Text variant="subhead" color="textSecondary">
            {t('workout.rest.of', { time: timeText(total) })}
          </Text>
        </View>
      </View>
      <View style={styles.buttons}>
        <SecondaryButton
          label={t('workout.rest.more')}
          onPress={() => timer.extend(MORE_SECONDS)}
          style={styles.button}
        />
        <SecondaryButton
          label={t('workout.rest.skip')}
          onPress={() => timer.skip()}
          style={styles.button}
        />
      </View>
      <Card cornerRadius={radius.cardTile} style={styles.next}>
        <View style={styles.nextTexts}>
          <Text variant="footnote" color="textSecondary">
            {t('workout.rest.then')}
          </Text>
          <Text variant="bodyRowStrong">{next}</Text>
        </View>
        <Text variant="footnote" color="textSecondary">
          {t('workout.rest.vibration')}
        </Text>
      </Card>
    </Animated.View>
  );
}

/** Folded: the keypad is free and the time still visible. */
function FoldedRest({ timer }: Pick<RestProps, 'timer'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  const remaining = useRemaining(timer);
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={[styles.pill, { top }]}>
      <Touchable
        accessibilityLabel={t('workout.rest.left', { time: timeText(remaining) })}
        onPress={() => timer.setOpen(true)}
      >
        <Glass cornerRadius={radius.chip} style={styles.pillContent}>
          <Text variant="calloutStrong" color="accent">
            {timeText(remaining)}
          </Text>
        </Glass>
      </Touchable>
    </Animated.View>
  );
}

export function RestOverlay() {
  const timer = useRestTimer();
  const view = useSyncExternalStore(timer.subscribe, timer.view);
  if (!view) return null;
  return view.isOpen ? <OpenRest timer={timer} total={view.total} /> : <FoldedRest timer={timer} />;
}

const useStyles = makeStyles(({ colors }) => ({
  screen: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.bg,
    paddingHorizontal: layout.screenMargin,
  },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  balance: { width: 40 },
  ring: { marginTop: 56, alignSelf: 'center' },
  time: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.x6,
  },
  buttons: { marginTop: 44, flexDirection: 'row', gap: spacing.x10 },
  button: { flex: 1 },
  next: {
    marginTop: spacing.x14,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.x8,
  },
  nextTexts: { flexShrink: 1, gap: spacing.x2 },
  pill: { position: 'absolute', alignSelf: 'center', marginTop: 68 },
  pillContent: { paddingHorizontal: spacing.x14, paddingVertical: spacing.x6 },
}));
