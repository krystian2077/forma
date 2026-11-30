import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import { useHistory, useHistoryTexts, useHistoryVersion } from '@/features/history';
import { formatShortDate } from '@/platform/format/format';
import { Card, CardFace, makeStyles, Symbol, Text, Touchable } from '@/ui';

const ICON = 15;
const SHOWN = 3;

/** Of all exercises, the latest first. */
function useLatestRecords() {
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  const { record } = useHistoryTexts();
  const events = useMemo(() => {
    const ids = version >= 0 ? [...repository.knownFingerprints().keys()] : [];
    return ids
      .flatMap((id) =>
        records.of(id).events.map((event) => ({ id, name: repository.nameOf(id), event })),
      )
      .sort((a, b) => b.event.date.localeCompare(a.event.date))
      .slice(0, SHOWN);
  }, [repository, records, version]);
  return events.map(({ event, ...rest }) => ({ ...rest, text: record(event), date: event.date }));
}

function useSummary(): CardSummary {
  const { t } = useTranslation();
  const [last] = useLatestRecords();
  return {
    hasData: last !== undefined,
    detail: last ? `${last.name} ${last.text}` : t('cards.detail.lastRecord'),
  };
}

function Trophy() {
  const styles = useStyles();
  return (
    <View style={styles.trophy}>
      <Symbol name="trophy.fill" size={ICON} color="record" />
    </View>
  );
}

const lastRecord: CardDefinition = {
  type: 'lastRecord',
  screen: 'home',
  category: 'progress',
  sizes: ['small'],
  module: 'records',
  useSummary,
  Card() {
    const { t } = useTranslation();
    const router = useRouter();
    const [last] = useLatestRecords();
    if (!last) return null;
    return (
      <CardFace
        title={t('cards.name.lastRecord')}
        value={last.text}
        detail={`${last.name} · ${formatShortDate(last.date)}`}
        onPress={() => router.push('/history/records')}
      >
        <Trophy />
      </CardFace>
    );
  },
  Preview: Trophy,
};

const recentRecords: CardDefinition = {
  type: 'recentRecords',
  screen: 'history',
  category: 'progress',
  sizes: ['large'],
  module: 'records',
  useSummary,
  Card() {
    const { t } = useTranslation();
    const router = useRouter();
    const styles = useStyles();
    const latest = useLatestRecords();
    const open = (id: string) => router.push({ pathname: '/exercise/[id]', params: { id } });
    return (
      <Card cornerRadius={radius.setGrid} style={styles.card}>
        <Text variant="bodyRowStrong" accessibilityRole="header">
          {t('cards.name.recentRecords')}
        </Text>
        {latest.map(({ id, name, text, date }) => (
          <Touchable
            key={`${id} ${text}`}
            accessibilityLabel={`${name}, ${text}, ${formatShortDate(date)}`}
            scale="card"
            onPress={() => open(id)}
            style={styles.row}
          >
            <Trophy />
            <Text variant="subheadStrong" style={styles.name}>
              {name}
            </Text>
            <View style={styles.values}>
              <Text variant="subheadStrong">{text}</Text>
              <Text variant="caption" color="textSecondary">
                {formatShortDate(date)}
              </Text>
            </View>
          </Touchable>
        ))}
      </Card>
    );
  },
  Preview: Trophy,
};

export const recordCards = [lastRecord, recentRecords];

const useStyles = makeStyles(({ colors }) => ({
  card: { padding: spacing.x16, gap: spacing.x12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.x12 },
  name: { flex: 1 },
  values: { alignItems: 'flex-end' },
  trophy: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
