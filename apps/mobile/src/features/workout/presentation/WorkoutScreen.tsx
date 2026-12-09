import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, SlideInLeft, SlideInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Slot } from '@/composition/modules';
import { useSetting } from '@/features/settings';
import { useIsOffline } from '@/platform/network/useIsOffline';
import {
  CircleButton,
  GlassButton,
  makeStyles,
  OfflinePill,
  ProgressSegments,
  SecondaryButton,
  Text,
  useAnnouncement,
  useMotion,
} from '@/ui';

import { Elapsed } from './Elapsed';
import { ExerciseHeader } from './ExerciseHeader';
import { GridFooter } from './GridFooter';
import { Keypad } from './Keypad';
import { LastResult } from './LastResult';
import { LoadSwitch } from './LoadSwitch';
import { ReserveRow } from './ReserveRow';
import { RowScroll } from './RowScroll';
import { SetGrid } from './SetGrid';
import { TimedSet } from './TimedSet';
import { PrimaryActionProvider } from './PrimaryAction';
import { usePrimary } from './usePrimary';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

const KEEP_AWAKE = 'workout';
const SWIPE_DISTANCE = 60;
const SWIPE_START = 20;

function useKeepAwake(): void {
  const [isOn] = useSetting('training.keepAwake');
  useEffect(() => {
    if (!isOn) return;
    const held = activateKeepAwakeAsync(KEEP_AWAKE);
    held.catch(() => undefined);
    // Letting go before it is held would fail, and then leave the screen on for good.
    return () => void held.then(() => deactivateKeepAwake(KEEP_AWAKE)).catch(() => undefined);
  }, [isOn]);
}

function TopBar() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const name = useWorkout((view) => view?.name ?? '');
  const startedAt = useWorkout((view) => view?.startedAt ?? null);
  return (
    <View style={styles.bar}>
      <CircleButton
        symbol="chevron.down"
        accessibilityLabel={t('workout.fold')}
        onPress={() => router.back()}
      />
      <View style={styles.barTexts}>
        <Text variant="subheadStrong" numberOfLines={1}>
          {name}
        </Text>
        {startedAt ? <Elapsed since={startedAt} variant="footnote" color="textSecondary" /> : null}
      </View>
      <GlassButton label={t('workout.finish')} onPress={() => router.push('/workout/finish')} />
    </View>
  );
}

function Progress() {
  const { t } = useTranslation();
  const styles = useStyles();
  const text = useWorkout((view) => view?.progress.join() ?? '');
  const store = useWorkoutStore();
  const index = useWorkout((view) => view?.index ?? 0);
  const states = useMemo(() => text.split(',') as ('done' | 'current' | 'open')[], [text]);
  return (
    // Swiping between exercises belongs to the eyes; VoiceOver adjusts this bar instead.
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t('workout.progress')}
      accessibilityValue={{
        text: t('workout.exerciseOf', { number: index + 1, count: states.length }),
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        store.go(nativeEvent.actionName === 'increment' ? index + 1 : index - 1)
      }
      style={styles.progress}
    >
      <ProgressSegments
        total={states.length}
        completed={states.filter((state) => state === 'done').length}
        states={states}
        accessibilityLabel={t('workout.progress')}
      />
    </View>
  );
}

/** An exercise whose kind of set is not here yet, or one that was skipped. */
function WithoutGrid() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const isSkipped = useWorkout((view) => view?.exercise.isSkipped ?? false);
  const hasGrid = useWorkout((view) => view?.exercise.shape != null);
  if (hasGrid && !isSkipped) return null;
  return (
    <View style={styles.note}>
      <Text variant="paragraph" color="textSecondary" align="center">
        {t(isSkipped ? 'workout.skipped' : 'workout.unsupported')}
      </Text>
      <SecondaryButton
        label={t(isSkipped ? 'workout.unskip' : 'workout.skip')}
        onPress={() => (isSkipped ? store.unskip() : store.skip())}
      />
    </View>
  );
}

/** Slides in from the side it comes from; only the direction of the last move matters. */
function useSlide(index: number) {
  const motion = useMotion();
  const [move, setMove] = useState({ index, isForward: true });
  if (move.index !== index) setMove({ index, isForward: index > move.index });
  if (motion === 'none') return {};
  if (motion === 'calm') return { entering: FadeIn, exiting: FadeOut };
  return {
    entering: (move.isForward ? SlideInRight : SlideInLeft).duration(250),
    exiting: FadeOut,
  };
}

function Exercise() {
  const styles = useStyles();
  const index = useWorkout((view) => view?.index ?? 0);
  const key = useWorkout((view) => view?.exercise.id ?? '');
  const isSkipped = useWorkout((view) => view?.exercise.isSkipped ?? false);
  const name = useWorkout((view) => view?.exercise.name ?? '');
  const [showsLast] = useSetting('training.lastResultAtSet');
  const slide = useSlide(index);
  useAnnouncement(name || null);
  return (
    <Animated.View key={key} {...slide} style={styles.exercise}>
      <RowScroll>
        <ExerciseHeader />
        {isSkipped ? null : <LastResult isOn={showsLast} />}
        {isSkipped ? null : <LoadSwitch />}
        {isSkipped ? null : <TimedSet />}
        {isSkipped ? null : <SetGrid />}
        {isSkipped ? null : <GridFooter />}
        {isSkipped ? null : <ReserveRow />}
        <WithoutGrid />
      </RowScroll>
    </Animated.View>
  );
}

/** A3 Seria, and A4 for exercises done one side at a time. */
export function WorkoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useWorkoutStore();
  const { top } = useSafeAreaInsets();
  const isRunning = useWorkout((view) => view !== null);
  const canType = useWorkout((view) => view?.exercise.shape != null && !view.exercise.isSkipped);
  const isOffline = useIsOffline();
  const primary = usePrimary();
  useKeepAwake();
  useEffect(() => {
    // Finished here, or on another phone.
    if (!isRunning) router.dismissTo('/');
  }, [isRunning, router]);

  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-SWIPE_START, SWIPE_START])
        .failOffsetY([-SWIPE_START, SWIPE_START])
        .onEnd(({ translationX }) => {
          if (Math.abs(translationX) < SWIPE_DISTANCE) return;
          const index = store.view()?.index ?? 0;
          store.go(translationX < 0 ? index + 1 : index - 1);
        }),
    [store],
  );

  if (!isRunning) return <View style={styles.screen} />;
  return (
    <PrimaryActionProvider value={primary}>
      <View style={[styles.screen, { paddingTop: top }]}>
        <GestureDetector gesture={swipe}>
          <View style={styles.body}>
            <TopBar />
            <OfflinePill isVisible={isOffline} label={t('offline')} />
            <Progress />
            <Exercise />
          </View>
        </GestureDetector>
        {canType ? <Keypad onPrimary={primary} /> : null}
        <Slot name="workout.overlay" />
      </View>
    </PrimaryActionProvider>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingHorizontal: layout.screenMargin, overflow: 'hidden' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.x8,
  },
  barTexts: { flex: 1, alignItems: 'center', gap: 1 },
  progress: { marginTop: spacing.x18 },
  exercise: { flex: 1 },
  note: { marginTop: spacing.x24, gap: spacing.x16 },
}));
