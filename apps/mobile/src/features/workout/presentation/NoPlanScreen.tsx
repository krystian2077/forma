import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useToday } from '@/composition/useToday';
import { formatLongDate } from '@/platform/format/format';
import { useIsOffline } from '@/platform/network/useIsOffline';
import {
  Appear,
  EmptyState,
  OfflinePill,
  PrimaryButton,
  ScreenTab,
  SecondaryButton,
  TextButton,
} from '@/ui';

import { MeButton } from './MeButton';

const TOP_GAP = 60;

/** K1 StartBezPlanu. */
export function NoPlanScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const today = useToday();
  const isOffline = useIsOffline();
  return (
    <ScreenTab
      title={t('tabs.workout')}
      eyebrow={formatLongDate(today)}
      hasGlow={false}
      action={<MeButton />}
    >
      {/* Moves to the set screen, its place in the mockup, with Session 5. */}
      <OfflinePill isVisible={isOffline} label={t('offline')} />
      <View style={{ marginTop: TOP_GAP }}>
        <Appear>
          <EmptyState
            emphasis="hero"
            symbol="dumbbell.fill"
            title={t('noPlan.title')}
            description={t('noPlan.description')}
          >
            <PrimaryButton label={t('forMe.title')} onPress={() => router.push('/plan/for-me')} />
            <SecondaryButton
              label={t('noPlan.browsePrograms')}
              onPress={() => router.push('/programs')}
            />
            <TextButton label={t('noPlan.own')} onPress={() => router.push('/plan/own')} />
            <TextButton label={t('noPlan.now')} onPress={() => router.push('/start/quick')} />
          </EmptyState>
        </Appear>
      </View>
    </ScreenTab>
  );
}
