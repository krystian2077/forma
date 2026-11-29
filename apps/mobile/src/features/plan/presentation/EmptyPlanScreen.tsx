import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Appear, EmptyState, PrimaryButton, ScreenTab, SecondaryButton } from '@/ui';

const TOP_GAP = 60;

/** No mockup exists for an empty Plan tab: K1 without the date and the empty workout. */
export function EmptyPlanScreen() {
  const { t } = useTranslation();
  return (
    <ScreenTab title={t('tabs.plan')} hasGlow={false}>
      <View style={{ marginTop: TOP_GAP }}>
        <Appear>
          <EmptyState
            emphasis="hero"
            symbol="list.bullet.rectangle"
            title={t('noPlan.title')}
            description={t('emptyPlan.description')}
          >
            <PrimaryButton label={t('noPlan.createPlan')} symbol="sparkle" />
            <SecondaryButton label={t('noPlan.browsePrograms')} />
          </EmptyState>
        </Appear>
      </View>
    </ScreenTab>
  );
}
