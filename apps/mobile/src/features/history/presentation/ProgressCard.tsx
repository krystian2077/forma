import { useModule } from '@/composition/modules';
import { radius, spacing } from '@forma/design';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatShortDate } from '@/platform/format/format';
import { Card, LineChart, makeStyles, Segmented, Text, Touchable } from '@/ui';

import { progressOf, spread, type Measure } from '../domain/calendar';
import type { ExerciseRecords } from '../domain/records';
import { kilograms, useHistoryTexts } from './useHistoryTexts';

const LABELS = 5;
const SWITCH_WIDTH = 150;

interface ProgressCardProps {
  readonly name: string;
  readonly detail: string;
  readonly records: ExerciseRecords;
  /** Absent on the screen of the exercise itself. */
  readonly onOpen?: (() => void) | undefined;
}

function Name({ name, detail, onOpen }: Omit<ProgressCardProps, 'records'>) {
  const styles = useStyles();
  const texts = (
    <>
      <Text variant="bodyRowStrong">{name}</Text>
      {detail ? (
        <Text variant="footnote" color="textSecondary">
          {detail}
        </Text>
      ) : null}
    </>
  );
  if (!onOpen) return <View style={styles.texts}>{texts}</View>;
  return (
    <Touchable
      accessibilityLabel={[name, detail].filter(Boolean).join(', ')}
      onPress={onOpen}
      style={styles.texts}
    >
      {texts}
    </Touchable>
  );
}

/** The weight of an exercise over time, or its repetitions. */
export function ProgressCard({ name, detail, records, onOpen }: ProgressCardProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { difference } = useHistoryTexts();
  const { points, heaviest } = records;
  const hasWeight = points.some(({ grams }) => grams > 0);
  const [chosen, setChosen] = useState<Measure>('weight');
  const measure = hasWeight ? chosen : 'reps';
  const progress = progressOf(points, measure);
  const { isEnabled: hasRecords } = useModule('records');
  if (!progress) return null;

  const isWeight = measure === 'weight';
  const unit = t(isWeight ? 'workout.grid.kg' : 'workout.grid.reps');
  const value = isWeight ? kilograms(progress.last) : String(progress.last);
  const change = t('history.since', {
    change: difference(measure, progress.change),
    date: formatShortDate(progress.since),
  });
  return (
    <Card cornerRadius={radius.setGrid} style={styles.card}>
      <View style={styles.head}>
        <Name name={name} detail={detail} onOpen={onOpen} />
        {hasWeight ? (
          <Segmented
            accessibilityLabel={t('history.measure')}
            width={SWITCH_WIDTH}
            value={measure}
            onChange={setChosen}
            options={[
              { value: 'weight', label: t('history.weight') },
              { value: 'reps', label: t('history.reps') },
            ]}
          />
        ) : null}
      </View>
      <View style={styles.numbers} accessible>
        <Text variant="title1">{value}</Text>
        <Text variant="bodyRowStrong" color="textSecondary">
          {unit}
        </Text>
        <Text variant="calloutStrong" color={progress.change < 0 ? 'textSecondary' : 'accent'}>
          {change}
        </Text>
      </View>
      <LineChart
        values={progress.values}
        labels={spread(progress.dates, LABELS).map(formatShortDate)}
        isRecord={hasRecords && isWeight && heaviest?.date === progress.dates.at(-1)}
        describe={(index) => {
          const one = progress.values[index] ?? 0;
          const date = progress.dates[index];
          const amount = isWeight ? kilograms(one) : String(one);
          return `${amount} ${unit} · ${date ? formatShortDate(date) : ''}`;
        }}
        accessibilityLabel={`${name}, ${value} ${unit}, ${change}`}
      />
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  card: { padding: spacing.x16, gap: spacing.x14 },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.x8 },
  texts: { flex: 1, gap: spacing.x2 },
  numbers: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.x6, flexWrap: 'wrap' },
}));
