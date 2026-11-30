import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import { useCurrentMonth, useHistoryTexts, volumeText } from '@/features/history';
import { formatMonth } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';
import { CardFace, Symbol } from '@/ui';

import { useMonth } from './MonthScreen';

function useThisMonth() {
  const month = useCurrentMonth();
  return { month, ...useMonth(month) };
}

/** Miesiąc w skrócie in the history. */
export const monthCard: CardDefinition = {
  type: 'month',
  screen: 'history',
  category: 'progress',
  sizes: ['large', 'small'],
  module: 'monthSummary',
  useSummary(): CardSummary {
    const { t } = useTranslation();
    return { hasData: useThisMonth().totals.workouts > 0, detail: t('cards.detail.month') };
  },
  Card() {
    const { t, i18n } = useTranslation();
    const router = useRouter();
    const { sets } = useHistoryTexts();
    const { month, totals } = useThisMonth();
    const { workouts: count } = totals;
    return (
      <CardFace
        title={formatMonth(month)}
        value={t(`pin.times.${pluralForm(count, i18n.language)}`, { count })}
        detail={`${sets(totals.sets)} · ${volumeText(totals.grams)} kg`}
        onPress={() => router.push('/history/month')}
      />
    );
  },
  Preview: () => <Symbol name="calendar" size={26} color="accent" />,
};
