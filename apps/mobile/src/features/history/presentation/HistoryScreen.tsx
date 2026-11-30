import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { useModule } from '@/composition/modules';
import { useToday } from '@/composition/useToday';
import { CardGrid, CustomizePill } from '@/features/cards';
import { formatClock, formatLongDate } from '@/platform/format/format';
import { Appear, Chip, ListGroup, ListRow, makeStyles, ScreenTab, SectionHeader, Text } from '@/ui';

import type { PastWorkout } from '../application/ports';
import { isSameMonth, monthOf, type Month } from '../domain/calendar';
import { CalendarCard } from './CalendarCard';
import { EmptyHistoryScreen } from './EmptyHistoryScreen';
import { useHistory, useHistoryVersion } from './HistoryContext';
import { volumeText } from './useHistoryTexts';

/** A1 opens what is under the finger; the records are a module and may be off. */
function Views() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { isEnabled: hasRecords } = useModule('records');
  const { isEnabled: hasBalance } = useModule('balance');
  const { isEnabled: hasMonth } = useModule('monthSummary');
  const ways = [
    ...(hasRecords ? [['history.records', '/history/records'] as const] : []),
    ...(hasBalance ? [['history.balance', '/history/balance'] as const] : []),
    ...(hasMonth ? [['history.month', '/history/month'] as const] : []),
  ];
  if (ways.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipRow}
      contentContainerStyle={styles.chips}
    >
      <Chip label={t('history.workouts')} isSelected onPress={() => undefined} />
      {ways.map(([label, href]) => (
        <Chip key={href} label={t(label)} isSelected={false} onPress={() => router.push(href)} />
      ))}
    </ScrollView>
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

/** C1 Historia. */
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
    <ScreenTab
      title={t('tabs.history')}
      hasGlow={false}
      action={
        <CustomizePill
          onPress={() =>
            router.push({ pathname: '/cards/[screen]', params: { screen: 'history' } })
          }
        />
      }
    >
      <Views />
      <Appear style={styles.card}>
        <CalendarCard month={month} workouts={shown} onMonth={setChosen} onOpen={open} />
      </Appear>
      <CardGrid screen="history" />
      <Appear index={1}>
        <Workouts workouts={shown} onOpen={open} />
      </Appear>
    </ScreenTab>
  );
}

const useStyles = makeStyles(() => ({
  chipRow: { flexGrow: 0, marginTop: spacing.x14, marginHorizontal: -layout.screenMargin },
  chips: { gap: spacing.x8, paddingHorizontal: layout.screenMargin },
  card: { marginTop: spacing.x14 },
  section: { marginTop: spacing.x26, gap: spacing.x12 },
  none: { paddingHorizontal: spacing.x4 },
}));
