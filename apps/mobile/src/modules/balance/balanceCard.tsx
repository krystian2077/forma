import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardDefinition, CardProps, CardSummary } from '@/core/presentation/CardDefinition';
import { loadOf, PartBars } from '@/features/library';
import { BarChart, Card, CardFace, makeStyles, Text, Touchable } from '@/ui';
import { spacing } from '@forma/design';

import { useDone } from './useBalance';

const BARS = 46;
const NONE = -1;

function useLoad() {
  const load = loadOf(useDone());
  return { load, max: load[0]?.sets ?? 0, top: load[0] ?? null };
}

function Bars() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { load } = useLoad();
  return (
    <View style={styles.bars}>
      <BarChart
        values={load.map(({ sets }) => sets)}
        currentIndex={load.some(({ sets }) => sets > 0) ? 0 : NONE}
        height={BARS}
        accessibilityLabel={t('balance.title')}
      />
    </View>
  );
}

/** Bilans tygodnia on the main screen. */
export const balanceCard: CardDefinition = {
  type: 'balance',
  screen: 'home',
  category: 'progress',
  sizes: ['small', 'large'],
  module: 'balance',
  useSummary(): CardSummary {
    const { t } = useTranslation();
    return { hasData: useLoad().max > 0, detail: t('cards.detail.balance') };
  },
  Card({ size }: CardProps) {
    const { t } = useTranslation();
    const router = useRouter();
    const styles = useStyles();
    const { load, max, top } = useLoad();
    const open = () => router.push('/history/balance');
    if (!top) return null;
    const value = t('balance.topPart', { part: t(`library.part.${top.part}`), count: top.sets });
    if (size === 'small') {
      return (
        <CardFace title={t('cards.name.balance')} value={value} onPress={open}>
          <Bars />
        </CardFace>
      );
    }
    return (
      <Touchable
        accessibilityLabel={`${t('cards.name.balance')}, ${value}`}
        scale="card"
        onPress={open}
      >
        <Card style={styles.card}>
          <Text variant="bodyRowStrong">{t('cards.name.balance')}</Text>
          <PartBars load={load} max={max} />
        </Card>
      </Touchable>
    );
  },
  Preview: Bars,
};

const useStyles = makeStyles(() => ({
  bars: { alignSelf: 'stretch' },
  card: { padding: spacing.x16, gap: spacing.x12 },
}));
