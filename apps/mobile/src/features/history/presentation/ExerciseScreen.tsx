import { radius, spacing } from '@forma/design';
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useModule } from '@/composition/modules';
import { useEquipmentName, useExercise } from '@/features/library';
import { formatShortDate } from '@/platform/format/format';
import { BodyMap, Card, ListGroup, makeStyles, ScreenPush, SectionHeader, Text } from '@/ui';

import { useHistory, useHistoryVersion } from './HistoryContext';
import { ProgressCard } from './ProgressCard';
import { TilesOf } from './SummaryParts';
import { kilograms } from './useHistoryTexts';

const MAP_WIDTH = 92;
const SHOWN = 8;
const NBSP = ' ';

const capitalized = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const liftText = (grams: number, reps: number): string =>
  grams === 0 ? String(reps) : `${kilograms(grams)}${NBSP}×${NBSP}${reps}`;

function Technique({ id }: { readonly id: string }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const exercise = useExercise(id);
  if (!exercise) return null;
  const { technique, primaryMuscles, secondaryMuscles } = exercise;
  return (
    <>
      <View style={styles.section}>
        <SectionHeader title={t('history.muscles')} />
        <Card cornerRadius={radius.card} style={styles.map}>
          <BodyMap width={MAP_WIDTH} main={primaryMuscles} helping={secondaryMuscles} />
        </Card>
      </View>
      <View style={styles.section}>
        <SectionHeader title={t('history.technique')} />
        <ListGroup>
          {[technique.start, ...technique.steps].map((step, index) => (
            <View key={index} style={styles.step}>
              <View style={styles.number}>
                <Text variant="footnoteStrong" color="accent">
                  {String(index + 1)}
                </Text>
              </View>
              <Text variant="paragraph" color="textBody2" style={styles.grow}>
                {step}
              </Text>
            </View>
          ))}
        </ListGroup>
      </View>
    </>
  );
}

/** B6 Cwiczenie: what one reached in an exercise, and how to do it. */
export function ExerciseScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { repository, records: keeper } = useHistory();
  const version = useHistoryVersion();
  const { isEnabled: hasRecords } = useModule('records');
  const exercise = useExercise(id);
  const equipmentName = useEquipmentName();
  const records = useMemo(
    () => (version >= 0 ? keeper.of(id) : keeper.of(id)),
    [keeper, id, version],
  );
  const { heaviest, points, most } = records;
  const last = points.at(-1);
  const best = heaviest
    ? { value: kilograms(heaviest.grams), unit: 'kg' }
    : most[0]
      ? { value: String(most[0].reps), unit: t('workout.grid.reps') }
      : null;
  return (
    <ScreenPush title={repository.nameOf(id)} backLabel={t('back')}>
      {exercise ? (
        <Text variant="subhead" color="textSecondary" style={styles.lead}>
          {capitalized(equipmentName(exercise.equipmentDetail ?? exercise.equipment))}
        </Text>
      ) : null}
      {last ? (
        <View style={styles.tiles}>
          <TilesOf
            tiles={[
              ...(hasRecords && best
                ? [{ label: t('history.best'), color: 'record' as const, ...best }]
                : []),
              { label: t('history.last'), value: liftText(last.grams, last.reps) },
              { label: t('history.times'), value: String(points.length) },
            ]}
          />
        </View>
      ) : (
        <Text variant="subhead" color="textSecondary" style={styles.tiles}>
          {t('history.neverDone')}
        </Text>
      )}
      <View style={styles.card}>
        <ProgressCard name={t('history.progress')} detail="" records={records} />
      </View>
      {points.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title={t('history.lastTimes')} />
          <ListGroup>
            {points
              .slice(-SHOWN)
              .reverse()
              .map(({ sessionId, date, grams, reps }) => (
                <View key={sessionId} style={styles.row}>
                  <Text variant="subhead" color="textSecondary" style={styles.grow}>
                    {formatShortDate(date)}
                  </Text>
                  <Text variant="subheadStrong">{liftText(grams, reps)}</Text>
                </View>
              ))}
          </ListGroup>
        </View>
      ) : null}
      <Technique id={id} />
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  tiles: { marginTop: spacing.x18 },
  card: { marginTop: spacing.x12 },
  section: { marginTop: spacing.x22, gap: spacing.x10 },
  map: { alignItems: 'center', padding: spacing.x16 },
  step: {
    flexDirection: 'row',
    gap: spacing.x12,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x12,
  },
  number: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x12,
  },
  grow: { flex: 1 },
}));
