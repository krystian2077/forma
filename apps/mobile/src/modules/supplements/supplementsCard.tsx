import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import { groupsOf, useCabinet } from '@/features/supplements';
import { CardFace, Ring, Symbol } from '@/ui';

const RING = 46;
const RING_WIDTH = 7;

function useToday() {
  const { supplements, day } = useCabinet();
  const items = groupsOf(supplements, day).flatMap((group) => group.items);
  return { taken: items.filter(({ at }) => at !== null).length, all: items.length };
}

/** Suplementy dziś on the main screen. */
export const supplementsCard: CardDefinition = {
  type: 'supplements',
  screen: 'home',
  category: 'body',
  sizes: ['small'],
  module: 'supplements',
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const { taken, all } = useToday();
    return {
      hasData: all > 0,
      detail: all > 0 ? t('workout.doneOf', { done: taken, all }) : t('cards.detail.supplements'),
    };
  },
  Card() {
    const { t } = useTranslation();
    const router = useRouter();
    const { taken, all } = useToday();
    const text = t('workout.doneOf', { done: taken, all });
    return (
      <CardFace
        title={t('cards.name.supplements')}
        value={text}
        onPress={() => router.navigate('/supplements')}
      >
        <Ring
          diameter={RING}
          thickness={RING_WIDTH}
          progress={all === 0 ? 0 : taken / all}
          accessibilityLabel={text}
        />
      </CardFace>
    );
  },
  Preview: () => <Symbol name="pills.fill" size={26} color="accent" />,
};
