import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  CalendarCard,
  isSameMonth,
  monthOf,
  shiftMonth,
  TilesOf,
  useCurrentMonth,
  useHasRecords,
  useHistory,
  useHistoryTexts,
  useHistoryVersion,
  type Month,
} from '@/features/history';
import { formatMonth, formatNumber } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';
import { Appear, ListGroup, makeStyles, Note, ScreenPush, SectionHeader, Text } from '@/ui';

import { countIn, progressIn, totalsOf } from './monthSummary';

const TON = 1_000_000;

const pad = (value: number) => String(value).padStart(2, '0');
const firstOf = ({ year, month }: Month) => `${year}-${pad(month)}-01`;

/** Everything the summary of one month tells. */
export function useMonth(month: Month) {
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  return useMemo(() => {
    const period = { from: firstOf(month), to: firstOf(shiftMonth(month, 1)) };
    const all = version >= 0 ? repository.workouts() : [];
    const workouts = all.filter(({ date }) => isSameMonth(monthOf(date), month));
    const known = [...repository.knownFingerprints().keys()].map((exerciseId) => ({
      exerciseId,
      ...records.of(exerciseId),
    }));
    return {
      workouts,
      totals: totalsOf(workouts),
      progress: progressIn(period, known).map((one) => ({
        ...one,
        name: repository.nameOf(one.exerciseId),
      })),
      records: countIn(
        period,
        known.flatMap(({ events }) => events.map(({ date }) => date)),
      ),
    };
  }, [repository, records, version, month]);
}

/** Miesiac: one month at a glance. */
export function MonthScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const current = useCurrentMonth();
  const { difference } = useHistoryTexts();
  const hasRecords = useHasRecords();
  const [chosen, setChosen] = useState<Month | null>(null);
  const month = chosen ?? current;
  const { workouts, totals, progress, records } = useMonth(month);
  const recordsText = t(`month.records.${pluralForm(records, i18n.language)}`, { count: records });
  return (
    <ScreenPush title={formatMonth(month)} backLabel={t('back')}>
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t('month.title')}
      </Text>
      <Appear style={styles.section}>
        <CalendarCard
          month={month}
          workouts={workouts}
          onMonth={setChosen}
          onOpen={({ id }) => router.push({ pathname: '/history/[id]', params: { id } })}
        />
      </Appear>
      <Appear index={1} style={styles.section}>
        <TilesOf
          tiles={[
            { label: t('history.workouts'), value: String(totals.workouts) },
            { label: t('summary.sections.sets'), value: String(totals.sets) },
            {
              label: t('summary.sections.volume'),
              value: formatNumber(totals.grams / TON, { maxDecimals: 1 }),
              unit: 't',
            },
          ]}
        />
      </Appear>
      {progress.length > 0 ? (
        <Appear index={2} style={styles.progress}>
          <SectionHeader title={t('month.progress')} detail={t('month.before')} />
          <ListGroup>
            {progress.map(({ exerciseId, name, change }) => (
              <View key={exerciseId} accessible style={styles.row}>
                <Text variant="subhead" style={styles.name}>
                  {name}
                </Text>
                <Text variant="subheadStrong" color="accent">
                  {difference('weight', change)}
                </Text>
              </View>
            ))}
          </ListGroup>
        </Appear>
      ) : null}
      {hasRecords && records > 0 ? (
        <View style={styles.section}>
          <Note text={recordsText} />
        </View>
      ) : null}
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  lead: { marginTop: spacing.x6, marginHorizontal: layout.titleInset },
  section: { marginTop: spacing.x14 },
  progress: { marginTop: spacing.x22, gap: spacing.x12 },
  row: {
    flexDirection: 'row',
    gap: spacing.x8,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x14,
  },
  name: { flex: 1 },
}));
