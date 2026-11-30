import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useModule } from '@/composition/modules';
import { useToday } from '@/composition/useToday';
import { useEquipmentName, useExercise } from '@/features/library';
import { formatClock, formatLongDate } from '@/platform/format/format';
import { Appear, Chip, ListGroup, ListRow, makeStyles, ScreenTab, SectionHeader, Text } from '@/ui';

import type { PastWorkout } from '../application/ports';
import { isSameMonth, monthOf, type Month } from '../domain/calendar';
import { CalendarCard } from './CalendarCard';
import { EmptyHistoryScreen } from './EmptyHistoryScreen';
import { useHistory, useHistoryVersion } from './HistoryContext';
import { ProgressCard } from './ProgressCard';
import { volumeText } from './useHistoryTexts';

/** Until cards can be pinned (Session 9): the exercise done most often. */
function useFavorite() {
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  return useMemo(() => {
    const id = version >= 0 ? repository.favoriteExercise() : null;
    return id ? { id, name: repository.nameOf(id), records: records.of(id) } : null;
  }, [repository, records, version]);
}

function Favorite() {
  const router = useRouter();
  const favorite = useFavorite();
  const exercise = useExercise(favorite?.id ?? '');
  const equipmentName = useEquipmentName();
  if (!favorite || favorite.records.points.length < 2) return null;
  return (
    <ProgressCard
      name={favorite.name}
      detail={exercise ? equipmentName(exercise.equipmentDetail ?? exercise.equipment) : ''}
      records={favorite.records}
      onOpen={() => router.push({ pathname: '/exercise/[id]', params: { id: favorite.id } })}
    />
  );
}

/** A1 opens what is under the finger; the records are a module and may be off. */
function Views() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { isEnabled } = useModule('records');
  if (!isEnabled) return null;
  return (
    <View style={styles.chips}>
      <Chip label={t('history.workouts')} isSelected onPress={() => undefined} />
      <Chip
        label={t('history.records')}
        isSelected={false}
        onPress={() => router.push('/history/records')}
      />
    </View>
  );
}

interface WorkoutsProps {
  readonly workouts: readonly PastWorkout[];
  readonly onOpen: (workout: PastWorkout) => void;
}

function Workouts({ workouts, onOpen }: WorkoutsProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <SectionHeader title={t('history.workouts')} detail={String(workouts.length)} />
      {workouts.length === 0 ? (
        <Text variant="subhead" color="textSecondary" style={styles.none}>
          {t('history.noneThisMonth')}
        </Text>
      ) : (
        <ListGroup>
          {workouts.map((workout) => (
            <ListRow
              key={workout.id}
              title={workout.name}
              subtitle={formatLongDate(workout.date)}
              value={`${formatClock(workout.seconds)} · ${volumeText(workout.grams)} kg`}
              onPress={() => onOpen(workout)}
            />
          ))}
        </ListGroup>
      )}
    </View>
  );
}

/** C1 Historia. Cards of the person's own choice join in Session 9. */
export function HistoryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { repository } = useHistory();
  const version = useHistoryVersion();
  const today = useToday();
  const [chosen, setChosen] = useState<Month | null>(null);
  const month = chosen ?? monthOf(today);
  const all = useMemo(() => (version >= 0 ? repository.workouts() : []), [repository, version]);
  const shown = all.filter(({ date }) => isSameMonth(monthOf(date), month));
  const open = useCallback(
    ({ id }: PastWorkout) => router.push({ pathname: '/history/[id]', params: { id } }),
    [router],
  );
  if (all.length === 0) return <EmptyHistoryScreen />;
  return (
    <ScreenTab title={t('tabs.history')} hasGlow={false}>
      <Views />
      <Appear style={styles.card}>
        <CalendarCard month={month} workouts={shown} onMonth={setChosen} onOpen={open} />
      </Appear>
      <Appear index={1} style={styles.card}>
        <Favorite />
      </Appear>
      <Appear index={2}>
        <Workouts workouts={shown} onOpen={open} />
      </Appear>
    </ScreenTab>
  );
}

const useStyles = makeStyles(() => ({
  chips: { flexDirection: 'row', gap: spacing.x8, marginTop: spacing.x14 },
  card: { marginTop: spacing.x14 },
  section: { marginTop: spacing.x26, gap: spacing.x12 },
  none: { paddingHorizontal: spacing.x4 },
}));
