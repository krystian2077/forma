import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Appear, EmptyState, PrimaryButton, ScreenTab } from '@/ui';

import { DashedTrend } from './DashedTrend';

const TOP_GAP = 70;

/** K2 HistoriaPusta. The button gets its destination with Session 5. */
export function EmptyHistoryScreen() {
  const { t } = useTranslation();
  return (
    <ScreenTab title={t('tabs.history')} hasGlow={false}>
      <View style={{ marginTop: TOP_GAP }}>
        <Appear>
          <EmptyState
            artwork={<DashedTrend />}
            title={t('emptyHistory.title')}
            description={t('emptyHistory.description')}
          >
            <PrimaryButton label={t('emptyHistory.start')} />
          </EmptyState>
        </Appear>
      </View>
    </ScreenTab>
  );
}
