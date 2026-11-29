import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useToday } from '@/composition/useToday';
import { formatLongDate } from '@/platform/format/format';
import { Appear, EmptyState, PrimaryButton, ScreenTab, SecondaryButton, TextButton } from '@/ui';

const TOP_GAP = 60;

/** K1 StartBezPlanu. The buttons get their destinations with Sessions 5, 7 and 10. */
export function NoPlanScreen() {
  const { t } = useTranslation();
  const today = useToday();
  return (
    <ScreenTab title={t('tabs.workout')} eyebrow={formatLongDate(today)} hasGlow={false}>
      <View style={{ marginTop: TOP_GAP }}>
        <Appear>
          <EmptyState
            emphasis="hero"
            symbol="dumbbell.fill"
            title={t('noPlan.title')}
            description={t('noPlan.description')}
          >
            <PrimaryButton label={t('noPlan.createPlan')} symbol="sparkle" />
            <SecondaryButton label={t('noPlan.browsePrograms')} />
            <TextButton label={t('noPlan.emptyWorkout')} />
          </EmptyState>
        </Appear>
      </View>
    </ScreenTab>
  );
}
