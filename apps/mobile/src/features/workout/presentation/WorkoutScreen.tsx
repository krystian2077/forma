import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  useHaptics,
  useMotion,
} from '@/ui';

import type { PrimaryResult } from '../application/workoutContract';
import type { WorkoutView } from '../application/workoutView';
import { canTime } from './canTime';
import { Elapsed } from './Elapsed';
import { ExerciseHeader } from './ExerciseHeader';
import { GridFooter } from './GridFooter';
import { Keypad } from './Keypad';
import { LoadSwitch } from './LoadSwitch';
import { RowScroll } from './RowScroll';
import { SetGrid } from './SetGrid';
import { TimedSet } from './TimedSet';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

const KEEP_AWAKE = 'workout';
const NEXT_AFTER_MS = 600;
/** Long enough to see the set land, short enough for a superset. */
const TURN_AFTER_MS = 350;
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

const isUntouched = ({ draft, isEditing }: WorkoutView): boolean =>
  !isEditing && !Object.values(draft?.cells ?? {}).some(Boolean);

/** Goes to the next exercise a moment after the last set, unless something happens before. */
function useAutoNext(): { plan: (to?: number | null) => void; cancel: () => void } {
  const store = useWorkoutStore();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const plan = useCallback(
    (to: number | null = null) => {
      cancel();
      const exercise = store.view()?.exercise.id;
      timer.current = setTimeout(
        () => {
          const view = store.view();
          if (to !== null) {
            // A key or a swipe meanwhile mean that the person stays here.
            if (view && view.exercise.id === exercise && isUntouched(view)) store.go(to);
            return;
          }
          // "+ Seria", an edit or a swipe meanwhile mean that the person is not done here.
          const isStillDone = view?.exercise.id === exercise && view?.draft === null;
          const next = store.next();
          if (isStillDone && next !== null) store.go(next);
        },
        to === null ? NEXT_AFTER_MS : TURN_AFTER_MS,
      );
    },
    [cancel, store],
  );
  useEffect(() => cancel, [cancel]);
  return { plan, cancel };
}

/** A set measured by time begins and ends with the same button, unless the time is typed. */
function mainAction(store: ReturnType<typeof useWorkoutStore>): PrimaryResult {
  const view = store.view();
  if (view?.timing != null) return store.kinds.stopTiming();
  if (!canTime(view)) return store.primary();
  store.kinds.startTiming();
  return { kind: 'moved' };
}

function usePrimary(): () => void {
  const store = useWorkoutStore();
  const router = useRouter();
  const haptics = useHaptics();
  const { plan } = useAutoNext();
  return useCallback(() => {
    if (store.view()?.draft === null) {
      const next = store.next();
      if (next === null) router.push('/workout/finish');
      else store.go(next);
      return;
    }
    const result = mainAction(store);
    if (result.kind === 'none') return;
    if (result.kind === 'moved') haptics.selection();
    else haptics.setSaved();
    if (result.kind !== 'saved') return;
    if (result.turn !== null) plan(result.turn);
    else if (result.isExerciseDone) plan();
  }, [store, router, haptics, plan]);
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
  const slide = useSlide(index);
  useAnnouncement(name || null);
  return (
    <Animated.View key={key} {...slide} style={styles.exercise}>
      <RowScroll>
        <ExerciseHeader />
        {isSkipped ? null : <LoadSwitch />}
        {isSkipped ? null : <TimedSet />}
        {isSkipped ? null : <SetGrid />}
        {isSkipped ? null : <GridFooter />}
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
