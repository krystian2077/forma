import { radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useModule } from '@/composition/modules';
import { useEquipmentName, useExercise } from '@/features/library';
import { useSetting } from '@/features/settings';
import { formatShortDate } from '@/platform/format/format';
import {
  BodyMap,
  Card,
  ListGroup,
  makeStyles,
  Note,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  SectionHeader,
  Text,
} from '@/ui';

import { bestMax } from '../domain/estimatedMax';
import type { ExerciseRecords } from '../domain/records';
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
  const steps = [technique.start, ...technique.steps].filter(Boolean);
  const [mistake] = technique.mistakes;
  return (
    <>
      <View style={styles.section}>
        <SectionHeader title={t('history.muscles')} />
        <Card cornerRadius={radius.card} style={styles.map}>
          <BodyMap width={MAP_WIDTH} main={primaryMuscles} helping={secondaryMuscles} />
          <View style={styles.chips}>
            {[...primaryMuscles, ...secondaryMuscles].map((muscle) => (
              <View
                key={muscle}
                style={[styles.chip, primaryMuscles.includes(muscle) && styles.mainChip]}
              >
                <Text
                  variant="footnoteStrong"
                  color={primaryMuscles.includes(muscle) ? 'onAccent' : 'text'}
                >
                  {t(`muscle.${muscle}`)}
                </Text>
              </View>
            ))}
          </View>
        </Card>
      </View>
      {steps.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title={t('history.technique')} />
          <ListGroup>
            {steps.map((step, index) => (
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
          {mistake ? <Note text={t('history.mistake', { text: mistake })} tone="warning" /> : null}
        </View>
      ) : null}
    </>
  );
}

interface ReachedProps {
  readonly records: ExerciseRecords;
}

function Reached({ records }: ReachedProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { isEnabled: hasRecords } = useModule('records');
  const { isEnabled: hasMax } = useModule('estimatedMax');
  const [formula] = useSetting('estimatedMax.formula');
  const { heaviest, points, most } = records;
  const max = hasMax ? bestMax(most, formula) : null;
  const last = points.at(-1);
  const best = heaviest
    ? { value: kilograms(heaviest.grams), unit: 'kg' }
    : most[0]
      ? { value: String(most[0].reps), unit: t('workout.grid.reps') }
      : null;
  return last ? (
    <View style={styles.tiles}>
      <TilesOf
        tiles={[
          ...(hasRecords && best
            ? [{ label: t('history.best'), color: 'record' as const, ...best }]
            : []),
          { label: t('history.last'), value: liftText(last.grams, last.reps) },
          max === null
            ? { label: t('history.times'), value: String(points.length) }
            : { label: t('history.max'), value: kilograms(max), unit: 'kg' },
        ]}
      />
    </View>
  ) : (
    <Text variant="subhead" color="textSecondary" style={styles.tiles}>
      {t('history.neverDone')}
    </Text>
  );
}

function LastTimes({ points }: Pick<ExerciseRecords, 'points'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  if (points.length === 0) return null;
  return (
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
  );
}

function AddToPlan({ id }: { readonly id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <ScreenFooter>
      <PrimaryButton
        label={t('plan.addToPlan')}
        onPress={() => router.push({ pathname: '/plan/add', params: { exercise: id } })}
      />
    </ScreenFooter>
  );
}

/** B6 Cwiczenie: what one reached in an exercise, and how to do it. */
export function ExerciseScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { id = '', add } = useLocalSearchParams<{ id: string; add?: string }>();
  const { repository, records: keeper } = useHistory();
  const version = useHistoryVersion();
  const exercise = useExercise(id);
  const equipmentName = useEquipmentName();
  const records = useMemo(
    () => (version >= 0 ? keeper.of(id) : keeper.of(id)),
    [keeper, id, version],
  );
  const { points } = records;
  return (
    <ScreenPush
      title={exercise?.namePl ?? repository.nameOf(id)}
      backLabel={t('back')}
      footer={add ? <AddToPlan id={id} /> : null}
    >
      {exercise ? (
        <Text variant="subhead" color="textSecondary" style={styles.lead}>
          {capitalized(equipmentName(exercise.equipmentDetail ?? exercise.equipment))}
        </Text>
      ) : null}
      <Reached records={records} />
      <View style={styles.card}>
        <ProgressCard name={t('history.progress')} detail="" records={records} />
      </View>
      <LastTimes points={points} />
      <Technique id={id} />
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  tiles: { marginTop: spacing.x18 },
  card: { marginTop: spacing.x12 },
  section: { marginTop: spacing.x22, gap: spacing.x10 },
  map: { alignItems: 'center', padding: spacing.x16, gap: spacing.x14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x6, justifyContent: 'center' },
  chip: {
    paddingHorizontal: spacing.x10,
    paddingVertical: spacing.x6,
    borderRadius: 10,
    borderCurve: 'continuous',
    backgroundColor: colors.accentSoft,
  },
  mainChip: { backgroundColor: colors.accent },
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
