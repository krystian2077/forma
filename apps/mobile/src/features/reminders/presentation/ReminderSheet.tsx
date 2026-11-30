import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { SecondaryButton, Sheet, TextButton } from '@/ui';

import { useReminders, useReminderStore } from './ReminderContext';

export function ReminderSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const store = useReminderStore();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const reminder = useReminders().find((one) => one.id === id);
  const remove = () => {
    router.back();
    store.remove(id);
  };
  return (
    <Sheet title={reminder?.title ?? ''} closeLabel={t('close')} onClose={() => router.back()}>
      <TextButton label={t('reminders.remove')} isDestructive onPress={remove} />
      <SecondaryButton label={t('workout.keep')} onPress={() => router.back()} />
    </Sheet>
  );
}
