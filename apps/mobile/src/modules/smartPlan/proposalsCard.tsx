import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import { useProposals } from '@/features/proposals';
import { pluralForm } from '@/platform/format/plural';
import { IconSquare, ListGroup, ListRow, Symbol } from '@/ui';

/** "3 propozycje do planu": one line, only when there is something. */
export const proposalsCard: CardDefinition = {
  type: 'proposals',
  screen: 'plan',
  category: 'plan',
  sizes: ['large'],
  module: 'smartPlan',
  useSummary(): CardSummary {
    const { t } = useTranslation();
    return { hasData: useProposals().length > 0, detail: t('cards.detail.proposals') };
  },
  Card() {
    const { t, i18n } = useTranslation();
    const router = useRouter();
    const count = useProposals().length;
    return (
      <ListGroup>
        <ListRow
          title={t(`proposals.count.${pluralForm(count, i18n.language)}`, { count })}
          icon={<IconSquare symbol="sparkles" tone="tint" />}
          onPress={() => router.push('/plan/proposals')}
        />
      </ListGroup>
    );
  },
  Preview: () => <Symbol name="sparkles" size={26} color="accent" />,
};
