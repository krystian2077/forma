import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardProps, CardSummary } from '@/core/presentation/CardDefinition';
import { useEquipmentName, useExercise } from '@/features/library';
import { Card, FittedChart, makeStyles, Text, Touchable } from '@/ui';

import { parsePinned, volumes, type Pinned } from '../domain/pinned';
import type { ExerciseRecords } from '../domain/records';
import { useHistory, useHistoryVersion } from './HistoryContext';
import { ProgressCard } from './ProgressCard';
import { kilograms, useHistoryTexts, volumeText } from './useHistoryTexts';

const CHART = 48;
const LONGEST = 24;
const MOST_TIMES = 6;
const NBSP = ' ';

interface Followed {
  readonly id: string;
  readonly name: string;
  readonly records: ExerciseRecords;
  readonly values: readonly number[];
}

/** Nobody has to choose: until then it is the exercise done most often. */
function useFollowed(config: CardProps['config']): readonly Followed[] {
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  return useMemo(() => {
    const { exerciseIds, measure }: Pinned = parsePinned(config);
    const favorite = version >= 0 ? repository.favoriteExercise() : null;
    const ids = exerciseIds.length > 0 ? exerciseIds : favorite ? [favorite] : [];
    return ids.flatMap((id) => {
      const known = records.of(id);
      const values =
        measure === 'volume'
          ? volumes(repository.setsOf(id))
          : known.points.map(({ grams, mostReps }) => grams || mostReps);
      if (values.length < 2) return [];
      const shown = values.slice(-LONGEST);
      return [{ id, name: repository.nameOf(id), records: known, values: shown }];
    });
  }, [repository, records, version, config]);
}

const useOpen = () => {
  const router = useRouter();
  return (id: string) => router.push({ pathname: '/exercise/[id]', params: { id } });
};

/** Historia.png: one exercise has the whole card. */
function Single({ followed: { id, name, records } }: { readonly followed: Followed }) {
  const open = useOpen();
  const exercise = useExercise(id);
  const equipmentName = useEquipmentName();
  return (
    <ProgressCard
      name={name}
      detail={exercise ? equipmentName(exercise.equipmentDetail ?? exercise.equipment) : ''}
      records={records}
      onOpen={() => open(id)}
    />
  );
}

interface ColumnProps {
  readonly followed: Followed;
  readonly measure: Pinned['measure'];
}

function Column({ followed, measure }: ColumnProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const open = useOpen();
  const { difference } = useHistoryTexts();
  const { id, name, values, records } = followed;
  const [first = 0] = values;
  const last = values.at(-1) ?? first;
  const isWeight = measure === 'volume' || records.points.some(({ grams }) => grams > 0);
  const text = measure === 'volume' ? volumeText(last) : kilograms(last);
  const value = isWeight ? `${text}${NBSP}kg` : `${last}${NBSP}${t('workout.grid.reps')}`;
  const change = difference(isWeight ? 'weight' : 'reps', last - first);
  return (
    <Touchable
      accessibilityLabel={`${name}, ${value}, ${change}`}
      scale="card"
      onPress={() => open(id)}
      style={styles.column}
    >
      <Text variant="footnote" color="textSecondary" numberOfLines={1}>
        {name}
      </Text>
      <View style={styles.numbers}>
        <Text variant="title3">{value}</Text>
        {last === first ? null : (
          <Text variant="captionStrong" color={last < first ? 'textSecondary' : 'success'}>
            {change}
          </Text>
        )}
      </View>
      <FittedChart values={values} height={CHART} accessibilityLabel={name} />
    </Touchable>
  );
}

export function PinnedCard({ config }: CardProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const followed = useFollowed(config);
  const { measure } = parsePinned(config);
  const [only, second] = followed;
  if (!only) return null;
  if (!second && measure === 'weight') return <Single followed={only} />;
  return (
    <Card cornerRadius={radius.setGrid} style={styles.card}>
      <View style={styles.head}>
        <Text variant="bodyRowStrong" accessibilityRole="header">
          {t('cards.name.pinned')}
        </Text>
        <Text variant="footnote" color="textSecondary">
          {t(`pin.measure.${measure}`)}
        </Text>
      </View>
      <View style={styles.columns}>
        {followed.map((one) => (
          <Column key={one.id} followed={one} measure={measure} />
        ))}
      </View>
    </Card>
  );
}

/** Of the favorite, because only a favorite is known before anything is pinned. */
export function usePinnedSummary(): CardSummary {
  const { t } = useTranslation();
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  const favorite = version >= 0 ? repository.favoriteExercise() : null;
  const times = favorite ? records.of(favorite).points.length : 0;
  return {
    hasData: times > 1,
    detail: t('cards.detail.pinned'),
    recommended:
      favorite && times >= MOST_TIMES
        ? t('cards.why.pinned', { name: repository.nameOf(favorite) })
        : null,
  };
}

const useStyles = makeStyles(() => ({
  card: { padding: spacing.x16, gap: spacing.x12 },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: spacing.x8,
  },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x14 },
  column: { flex: 1, minWidth: 96, gap: spacing.x4 },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 },
}));
