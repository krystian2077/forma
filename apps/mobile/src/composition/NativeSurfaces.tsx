import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useSetting } from '@/features/settings';
import { useOverview, useWorkout, useWorkoutTexts } from '@/features/workout';
import { useModule } from '@/composition/modules';
import { expoNotifier } from '@/platform/notifications/expoNotifier';
import { surfaces } from '@/platform/widgets/surfaces';
import { useTheme } from '@/ui';

/** The widget says what Today says, in the same words. */
function useTodayWidget(): void {
  const { t } = useTranslation();
  const { size } = useWorkoutTexts();
  const { today, upcoming, doneCount, week } = useOverview();
  const next = upcoming[0]?.day.name ?? '';
  const eyebrow = !today
    ? t('workout.freeDay')
    : today.isDone
      ? t('workout.doneEyebrow')
      : t('workout.todayLabel');
  const title = today?.day.name ?? (next ? t('workout.nextIs', { name: next }) : '');
  const meta = today ? size(today.day.exercises.length, today.day.sets) : '';
  const weekText = week.length > 0 ? t('widget.week', { done: doneCount, all: week.length }) : '';
  const { colors } = useTheme();
  const { bg, text, accent, textSecondary: dim } = colors;
  useEffect(() => {
    surfaces.today({ eyebrow, title, meta, week: weekText, colors: { bg, text, accent, dim } });
  }, [eyebrow, title, meta, weekText, bg, text, accent, dim]);
}

/** Only for those who turned it on: nothing appears on the lock screen unasked (product rule 1). */
function useWorkoutActivity(): void {
  const { t } = useTranslation();
  const [isOn] = useSetting('training.liveActivity');
  const { accent, textSecondary: dim } = useTheme().colors;
  const shown = useWorkout((view) => {
    if (!view) return null;
    const row = view.rows.find(({ state }) => state === 'active');
    const set = row ? t('widget.set', { number: row.label }) : t('widget.done');
    return [view.name, view.exercise.name, set].join('\n');
  });
  useEffect(() => {
    const [name = '', exercise = '', set = ''] = shown?.split('\n') ?? [];
    surfaces.workout(isOn && shown ? { name, exercise, set, accent, dim } : null);
  }, [isOn, shown, accent, dim]);
}

/**
 * The timer of a rest lives with its screen; a workout ended elsewhere, after the app was killed, or
 * a module turned off mid-rest must still take the end of the rest along (audit 2.12).
 */
function useQuietRest(): void {
  const hasWorkout = useWorkout((view) => view !== null);
  const { isEnabled } = useModule('restTimer');
  useEffect(() => {
    if (hasWorkout && isEnabled) return;
    void expoNotifier.silence('rest').catch(() => undefined);
    surfaces.rest(null);
  }, [hasWorkout, isEnabled]);
}

/** What the app shows outside itself. Renders nothing. */
export function NativeSurfaces() {
  useTodayWidget();
  useWorkoutActivity();
  useQuietRest();
  return null;
}
