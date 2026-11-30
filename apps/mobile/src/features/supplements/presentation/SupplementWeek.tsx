import { layout, radius, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { usePlanTexts } from '@/features/plan';
import { formatDayMonth } from '@/platform/format/format';
import { Card, makeStyles, Text } from '@/ui';

import { endOf, lastDays } from '../domain/supplement';
import { useCabinet } from './SupplementContext';

const WEEK = 7;
const BAR = 36;
const SHORT = 0.66;

/** How the last seven days went. */
export function Week() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { weekdayShort } = usePlanTexts();
  const { supplements, day } = useCabinet();
  const days = lastDays(supplements, day, WEEK);
  const sum = (of: (one: (typeof days)[number]) => number) =>
    days.reduce((all, one) => all + of(one), 0);
  const taken = sum((one) => one.taken);
  const due = sum((one) => one.due);
  return (
    <Card cornerRadius={radius.setGrid} style={styles.week}>
      <View style={styles.spread}>
        <Text variant="bodyRowStrong">{t('supplements.lastWeek')}</Text>
        <Text variant="callout" color="textSecondary">
          {t('workout.doneOf', { done: taken, all: due })}
        </Text>
      </View>
      <View style={styles.bars} accessibilityElementsHidden>
        {days.map(({ date, due: all, taken: done }) => (
          <View key={date.toString()} style={styles.barColumn}>
            <View style={styles.barPlace}>
              {all > 0 ? (
                <View
                  style={[
                    styles.bar,
                    done >= all ? styles.full : styles.partial,
                    done === 0 ? styles.empty : null,
                  ]}
                />
              ) : null}
            </View>
            <Text variant="caption" color="textSecondary" maxFontSizeMultiplier={1.1}>
              {weekdayShort(date.isoWeekday)}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

/** When packages will be empty. */
export function Ending() {
  const { t } = useTranslation();
  const { supplements, day } = useCabinet();
  const styles = useStyles();
  const soon = supplements.flatMap((one) => {
    const end = endOf(one, day);
    return end ? [{ id: one.id, name: one.name, end }] : [];
  });
  return soon.map(({ id, name, end }) => (
    <Text key={id} variant="footnote" color="textSecondary" style={styles.ending}>
      {t('supplements.ends', { name, date: formatDayMonth(end) })}
    </Text>
  ));
}

const useStyles = makeStyles(({ colors }) => ({
  week: { marginTop: spacing.x20, padding: spacing.x16, gap: spacing.x12 },
  spread: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.x8 },
  bars: { flexDirection: 'row', gap: spacing.x8 },
  barColumn: { flex: 1, alignItems: 'center', gap: spacing.x6 },
  barPlace: { height: BAR, alignSelf: 'stretch', justifyContent: 'flex-end' },
  bar: { borderRadius: radius.bar, borderCurve: 'continuous' },
  full: { height: BAR, backgroundColor: colors.accent },
  partial: { height: BAR * SHORT, backgroundColor: colors.accentMuted },
  empty: { height: 6, backgroundColor: colors.fill2 },
  ending: { marginTop: spacing.x10, marginHorizontal: layout.titleInset },
}));
