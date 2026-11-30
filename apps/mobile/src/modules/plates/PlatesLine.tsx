import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useExercise } from '@/features/library';
import { useSetting } from '@/features/settings';
import { gramsTyped, useWorkout } from '@/features/workout';
import { formatNumber } from '@/platform/format/format';
import { makeStyles, Text } from '@/ui';

import { grouped, loadingOf } from './plates';

const GRAMS = 1000;
const TALLEST_G = 25_000;
const BAR_HEIGHT = 22;
const PLATE_WIDTH = 4;
const MOST_SCALE = 1.35;
const SMALLEST = 0.35;

const kg = (grams: number): string => formatNumber(grams / GRAMS);

function Drawing({ perSide }: { readonly perSide: readonly number[] }) {
  const styles = useStyles();
  const plates = perSide.map((plate, index) => (
    <View
      key={index}
      style={[
        styles.plate,
        { height: BAR_HEIGHT * (SMALLEST + (1 - SMALLEST) * (plate / TALLEST_G)) },
      ]}
    />
  ));
  return (
    <View style={styles.drawing} accessibilityElementsHidden>
      <View style={[styles.side, styles.left]}>{plates}</View>
      <View style={styles.bar} />
      <View style={styles.side}>{plates}</View>
    </View>
  );
}

/** "Na stronę: 20 kg", under the name of an exercise with a barbell. */
export function PlatesLine() {
  const { t } = useTranslation();
  const styles = useStyles();
  const id = useWorkout((view) => view?.exercise.exerciseId ?? '');
  const grams = useWorkout(gramsTyped);
  const [bar] = useSetting('plates.bar');
  const equipment = useExercise(id)?.equipment;
  if (equipment !== 'barbell') return null;
  const barG = Number(bar) * GRAMS;
  const loading = grams === null ? null : loadingOf(grams, barG);
  const perSide = loading?.perSide ?? [];
  const sum = perSide.reduce((all, plate) => all + plate, 0);
  const list = grouped(perSide)
    .map(([plate, count]) => (count > 1 ? `${count} × ${kg(plate)}` : kg(plate)))
    .join(' + ');
  const isExact = loading === null || loading.totalG === grams;
  // One plate on each side is the sum itself.
  const plates = perSide.length > 1 ? list : '';
  const detail = isExact ? plates : t('plates.nearest', { kg: kg(loading.totalG) });
  return (
    <View accessible style={styles.line}>
      <Drawing perSide={perSide} />
      <Text
        variant="footnoteStrong"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={MOST_SCALE}
        style={styles.text}
      >
        {[t('plates.perSide', { kg: kg(sum) }), detail].filter(Boolean).join(' · ')}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10 },
  drawing: {
    width: 40,
    height: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  side: { flexDirection: 'row', alignItems: 'center', gap: 1.5 },
  left: { flexDirection: 'row-reverse' },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.fill3, maxWidth: 16 },
  plate: { width: PLATE_WIDTH, borderRadius: 2, backgroundColor: colors.accent },
  text: { flex: 1 },
}));
