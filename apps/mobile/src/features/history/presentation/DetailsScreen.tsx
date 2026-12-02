import { spacing } from '@forma/design';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { reserveOf } from '@/core/domain/Reserve';
import { View } from 'react-native';

import { Slot, useModule } from '@/composition/modules';
import {
  formatClock,
  formatClockShort,
  formatLongDate,
  formatTime,
} from '@/platform/format/format';
import { Card, ListGroup, makeStyles, ScreenPush, Text, Touchable } from '@/ui';

import type { PastExercise, PastWorkout } from '../application/ports';
import { eventsIn } from '../application/summary';
import { useHistory, useHistoryVersion } from './HistoryContext';
import { TilesOf } from './SummaryParts';
import { kilograms, volumeText } from './useHistoryTexts';

const NBSP = ' ';

interface Row {
  readonly key: string;
  readonly label: string;
  readonly text: string;
}

const SIGNS = { added: '+', band: '−' } as const;

/** "45 kg × 12", "+10 kg × 8", "12 powt.", "1:30", "20:00 · 2,6 km" */
function setText(set: PastExercise['sets'][number], unit: string): string {
  const { grams, reps, load, seconds, meters } = set;
  if (seconds != null && reps === 0) {
    const distance = meters == null ? '' : `${kilograms(meters)}${NBSP}km`;
    return [formatClockShort(seconds), distance].filter(Boolean).join(' · ');
  }
  if (grams === null) return `${reps}${NBSP}${unit}`;
  const sign = load ? SIGNS[load] : '';
  return `${sign}${kilograms(grams)}${NBSP}kg${NBSP}×${NBSP}${reps}`;
}

function reserveText(sides: PastExercise['sets'], t: TFunction): string[] {
  const reserve = reserveOf(sides[0]?.rpe);
  if (reserve === null) return [];
  return [t('workout.reserve.short', { value: reserve === 4 ? '4+' : String(reserve) })];
}

/** Two sides of a set are one line. */
function useRows(sets: PastExercise['sets']): readonly Row[] {
  const { t } = useTranslation();
  const places = [...new Set(sets.map(({ place }) => place))];
  let number = 0;
  return places.map((place) => {
    const sides = sets.filter((set) => set.place === place);
    const isWarmup = sides.some((side) => side.isWarmup);
    if (!isWarmup) number += 1;
    return {
      key: place,
      label: isWarmup ? t('workout.warmup') : t('workout.setNumber', { number }),
      text: [
        sides.map((side) => setText(side, t('workout.grid.reps'))).join(' / '),
        ...reserveText(sides, t),
      ].join(' · '),
    };
  });
}

interface ExerciseProps {
  readonly exercise: PastExercise;
  readonly hasRecord: boolean;
}

function Exercise({ exercise, hasRecord }: ExerciseProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const rows = useRows(exercise.sets);
  const record = t('history.record');
  return (
    <View style={styles.exercise}>
      <Touchable
        accessibilityLabel={hasRecord ? `${exercise.name}, ${record}` : exercise.name}
        onPress={() =>
          router.push({ pathname: '/exercise/[id]', params: { id: exercise.exerciseId } })
        }
        style={styles.name}
      >
        <Text variant="bodyRowStrong" style={styles.grow}>
          {exercise.name}
        </Text>
        {hasRecord ? (
          <Text variant="captionStrong" color="record" isUppercase>
            {record}
          </Text>
        ) : null}
      </Touchable>
      {rows.map(({ key, label, text }) => (
        <View key={key} accessible accessibilityLabel={`${label}, ${text}`} style={styles.row}>
          <Text variant="subhead" color="textSecondary" style={styles.grow}>
            {label}
          </Text>
          <Text variant="subheadStrong">{text}</Text>
        </View>
      ))}
    </View>
  );
}

interface ContentProps {
  readonly workout: PastWorkout;
  readonly exercises: readonly PastExercise[];
  readonly withRecord: ReadonlySet<string>;
}

function Content({ workout, exercises, withRecord }: ContentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { isEnabled: hasRecords } = useModule('records');
  const times = `${formatTime(workout.startedAt)}–${formatTime(workout.endedAt)}`;
  const date = formatLongDate(workout.date);
  return (
    <ScreenPush
      title={workout.name}
      backLabel={t('back')}
      action={{
        label: t('history.edit'),
        onPress: () => router.push({ pathname: '/history/edit', params: { id: workout.id } }),
      }}
    >
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {`${date.charAt(0).toLowerCase()}${date.slice(1)} · ${times}`}
      </Text>
      <View style={styles.tiles}>
        <TilesOf
          tiles={[
            { label: t('summary.sections.time'), value: formatClock(workout.seconds) },
            {
              label: t('summary.sections.volume'),
              value: volumeText(workout.grams),
              unit: 'kg',
            },
            { label: t('summary.sections.sets'), value: String(workout.sets) },
          ]}
        />
      </View>
      {exercises.length > 0 ? (
        <ListGroup>
          {exercises.map((exercise, index) => (
            <Exercise
              key={index}
              exercise={exercise}
              hasRecord={hasRecords && withRecord.has(exercise.exerciseId)}
            />
          ))}
        </ListGroup>
      ) : (
        <Card style={styles.exercise}>
          <Text variant="subhead" color="textSecondary">
            {t('history.noSets')}
          </Text>
        </Card>
      )}
      <Slot name="details.end" />
    </ScreenPush>
  );
}

/** C2 SzczegolyTreningu. */
export function DetailsScreen() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { repository } = useHistory();
  const version = useHistoryVersion();
  const found = useMemo(() => {
    const workout = version >= 0 ? repository.workout(id) : null;
    if (!workout) return null;
    const exercises = repository.exercisesOf(id).filter(({ sets }) => sets.length > 0);
    const beaten = exercises.filter(
      ({ exerciseId }) => eventsIn(repository.setsOf(exerciseId), workout).length > 0,
    );
    return {
      workout,
      exercises,
      withRecord: new Set(beaten.map(({ exerciseId }) => exerciseId)),
    };
  }, [repository, id, version]);
  // Deleted here or on another phone: there is nothing to look at any more.
  const isGone = found === null;
  useFocusEffect(
    useCallback(() => {
      if (isGone) router.back();
    }, [isGone, router]),
  );
  return found ? <Content {...found} /> : null;
}

const useStyles = makeStyles(() => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  tiles: { marginTop: spacing.x16, marginBottom: spacing.x14 },
  exercise: { paddingHorizontal: spacing.x16, paddingVertical: spacing.x14 },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x8,
    marginBottom: spacing.x6,
  },
  row: { flexDirection: 'row', gap: spacing.x8, paddingVertical: spacing.x4 },
  grow: { flex: 1 },
}));
