import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { useHaptics } from '@/ui';

import type { WorkoutStore } from '../application/WorkoutStore';
import type { PrimaryResult } from '../application/workoutContract';
import type { WorkoutView } from '../application/workoutView';
import { canTime } from './canTime';
import { useWorkoutStore } from './WorkoutContext';

const NEXT_AFTER_MS = 600;
/** Long enough to see the set land, short enough for a superset. */
const TURN_AFTER_MS = 350;
/** A second tap of the same finger: it would leave the exercise, or stop what has just begun. */
const SAME_TAP_MS = 400;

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
function mainAction(store: WorkoutStore): PrimaryResult {
  const view = store.view();
  if (view?.timing != null) return store.kinds.stopTiming();
  if (!canTime(view)) return store.primary();
  store.kinds.startTiming();
  return { kind: 'moved' };
}

/** What the second half of a double tap would spoil: a finished exercise, a set just begun. */
function isSameTap(store: WorkoutStore, savedAt: number): boolean {
  const view = store.view();
  if (view?.timing != null) return Math.abs(store.now() - view.timing) < SAME_TAP_MS;
  return view?.draft === null && performance.now() - savedAt < SAME_TAP_MS;
}

/** What the main button does. */
export function usePrimary(): () => void {
  const store = useWorkoutStore();
  const router = useRouter();
  const haptics = useHaptics();
  const { plan } = useAutoNext();
  const savedAt = useRef(-Infinity);
  return useCallback(() => {
    if (isSameTap(store, savedAt.current)) return;
    if (store.view()?.draft === null) {
      const next = store.next();
      if (next === null) router.push('/workout/finish');
      else store.go(next);
      return;
    }
    const result = mainAction(store);
    if (result.kind === 'none') return;
    savedAt.current = performance.now();
    if (result.kind === 'moved') {
      haptics.selection();
      return;
    }
    haptics.setSaved();
    if (result.kind !== 'saved') return;
    if (result.turn !== null) plan(result.turn);
    else if (result.isExerciseDone) plan();
  }, [store, router, haptics, plan]);
}
