import { radius, spacing } from '@forma/design';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import {
  PinnedCard,
  useHistory,
  useHistoryTexts,
  useHistoryVersion,
  usePinnedSummary,
  weeksInARow,
  weeksUpTo,
} from '@/features/history';
import { pluralForm } from '@/platform/format/plural';
import { BarChart, Card, makeStyles, Symbol, Text } from '@/ui';

import { useToday } from '../useToday';
import { weightOf } from './bodyCards';

const WEEKS = 6;
const BARS = 56;
const DOTS = 7;

const pinned: CardDefinition = {
  type: 'pinned',
  screen: 'history',
  category: 'progress',
  sizes: ['large'],
  settings: '/cards/pinned',
  useSummary: usePinnedSummary,
  Card: PinnedCard,
  Preview: () => <Symbol name="chart.line.uptrend.xyaxis" size={26} color="accent" />,
};

function useWeeks() {
  const { repository } = useHistory();
  const version = useHistoryVersion();
  const today = useToday();
  return useMemo(() => {
    const workouts = version >= 0 ? repository.workouts() : [];
    return {
      weeks: weeksUpTo(today, WEEKS, workouts),
      inARow: weeksInARow(today, workouts),
      hasData: workouts.length > 0,
    };
  }, [repository, version, today]);
}

function Bars({ height }: { readonly height: number }) {
  const { t } = useTranslation();
  const { weeks } = useWeeks();
  const values = weeks.map(({ sets }) => sets);
  return (
    <BarChart
      values={values}
      currentIndex={WEEKS - 1}
      height={height}
      accessibilityLabel={`${t('cards.name.volume')}: ${values.join(', ')}`}
    />
  );
}

const volume: CardDefinition = {
  type: 'volume',
  screen: 'history',
  category: 'progress',
  sizes: ['small', 'large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    return { hasData: useWeeks().hasData, detail: t('cards.detail.volume') };
  },
  Card() {
    const { t } = useTranslation();
    const styles = useStyles();
    const { sets } = useHistoryTexts();
    const { weeks } = useWeeks();
    const current = weeks.at(-1)?.sets ?? 0;
    const before = weeks.at(-2)?.sets ?? 0;
    return (
      <Card cornerRadius={radius.setGrid} style={styles.card}>
        <Text variant="bodyRowStrong" accessibilityRole="header">
          {t('cards.name.volume')}
        </Text>
        <View>
          <Text variant="title2Small">{sets(current)}</Text>
          <Text variant="caption" color="textSecondary">
            {t('cards.lastWeek', { text: sets(before) })}
          </Text>
        </View>
        <Bars height={BARS} />
        <Text variant="caption" color="textTertiary">
          {t('cards.lastWeeks', { count: WEEKS })}
        </Text>
      </Card>
    );
  },
  Preview: function VolumePreview() {
    const styles = useStyles();
    return (
      <View style={styles.bars}>
        <Bars height={36} />
      </View>
    );
  },
};

function useRow() {
  const { t, i18n } = useTranslation();
  const { inARow, hasData } = useWeeks();
  const text = t(`cards.weeks.${pluralForm(inARow, i18n.language)}`, { count: inARow });
  return { inARow, hasData, text };
}

const regularity: CardDefinition = {
  type: 'regularity',
  screen: 'history',
  category: 'progress',
  sizes: ['small', 'large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const { inARow, text } = useRow();
    return {
      hasData: inARow > 1,
      detail: t('cards.detail.regularity'),
      recommended: inARow > 1 ? t('cards.why.regularity', { weeks: text }) : null,
    };
  },
  Card() {
    const { t } = useTranslation();
    const styles = useStyles();
    const { inARow, text } = useRow();
    return (
      <Card cornerRadius={radius.setGrid} style={styles.card}>
        <Text variant="bodyRowStrong" accessibilityRole="header">
          {t('cards.name.regularity')}
        </Text>
        <View accessible>
          <Text variant="title2Small">{text}</Text>
          <Text variant="caption" color="textSecondary">
            {t('cards.inARow')}
          </Text>
        </View>
        <View style={styles.dots} accessibilityElementsHidden>
          {Array.from({ length: DOTS }, (_, index) => (
            <View key={index} style={[styles.dot, index < inARow ? styles.lit : styles.unlit]} />
          ))}
        </View>
        <Text variant="caption" color="textTertiary">
          {t('cards.everyWeek')}
        </Text>
      </Card>
    );
  },
  Preview: function RegularityPreview() {
    const { text } = useRow();
    return <Text variant="headline">{text}</Text>;
  },
};

/** The cards of the history that need no module (docs/06 §4). */
export const HISTORY_CARDS: readonly CardDefinition[] = [
  pinned,
  volume,
  regularity,
  weightOf('history', 'bodyWeight'),
];

const useStyles = makeStyles(({ colors }) => ({
  card: { flex: 1, padding: spacing.x16, gap: spacing.x10 },
  bars: { alignSelf: 'stretch' },
  dots: { flexDirection: 'row', gap: spacing.x4 },
  dot: { flex: 1, height: 26, borderRadius: 8, borderCurve: 'continuous' },
  lit: { backgroundColor: colors.accent },
  unlit: { borderWidth: 1.5, borderColor: colors.accent },
}));
