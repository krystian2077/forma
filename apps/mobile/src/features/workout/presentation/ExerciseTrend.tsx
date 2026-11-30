import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useHistory, useHistoryTexts, useHistoryVersion } from '@/features/history';
import { useSetting } from '@/features/settings';
import { pluralForm } from '@/platform/format/plural';
import { makeStyles, MiniChart, Text } from '@/ui';

import { useWorkout } from './WorkoutContext';

const SHOWN = 5;
const FEWEST = 3;
const WIDTH = 76;
const HEIGHT = 22;
const MOST_SCALE = 1.35;

/** What the line shows; null before there is something to see. */
function trendOf(points: readonly { readonly grams: number; readonly mostReps: number }[]) {
  const shown = points.slice(-SHOWN);
  if (shown.length < FEWEST) return null;
  const isWeight = shown.some(({ grams }) => grams > 0);
  const values = shown.map(({ grams, mostReps }) => (isWeight ? grams : mostReps));
  const measure = isWeight ? ('weight' as const) : ('reps' as const);
  return { values, measure, change: (values.at(-1) ?? 0) - (values[0] ?? 0) };
}

/** SeriaWykres: where the exercise is going, in one line. Old results never enter the fields. */
export function ExerciseTrend() {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const [isOn] = useSetting('hints.exerciseChart');
  const { records } = useHistory();
  const version = useHistoryVersion();
  const { difference } = useHistoryTexts();
  const id = useWorkout((view) => view?.exercise.exerciseId ?? '');
  const trend = isOn && version >= 0 ? trendOf(records.of(id).points) : null;
  if (!trend) return null;
  const { values, measure, change } = trend;
  const count = values.length;
  const text = [
    change === 0 ? t('summary.same') : difference(measure, change),
    t(`pin.times.${pluralForm(count, i18n.language)}`, { count }),
  ].join(' · ');
  return (
    <View accessible accessibilityLabel={text} style={styles.line}>
      <MiniChart values={values} width={WIDTH} height={HEIGHT} accessibilityLabel={text} />
      <Text
        variant="caption"
        color={change > 0 ? 'success' : 'textSecondary'}
        numberOfLines={1}
        maxFontSizeMultiplier={MOST_SCALE}
      >
        {text}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10 },
}));
