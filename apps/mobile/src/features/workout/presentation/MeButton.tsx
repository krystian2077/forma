import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { CircleButton } from '@/ui';

export function MeButton() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <CircleButton
      symbol="person"
      accessibilityLabel={t('me.open')}
      onPress={() => router.push('/me')}
    />
  );
}
