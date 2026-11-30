import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Accents } from '@/features/preferences';
import { PrimaryButton, Text } from '@/ui';

import { OnboardingScreen } from './OnboardingScreen';

/** OnbKolor. */
export function ColorScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <OnboardingScreen
      step={2}
      title={t('onboarding.colorTitle')}
      lead={t('onboarding.colorLead')}
      footer={
        <PrimaryButton
          label={t('onboarding.next')}
          onPress={() => router.push('/onboarding/start')}
        />
      }
    >
      <Accents />
      <Text variant="footnote" color="textTertiary">
        {t('onboarding.colorNote')}
      </Text>
    </OnboardingScreen>
  );
}
