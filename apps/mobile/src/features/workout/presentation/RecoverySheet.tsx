import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ListRow, ListGroup, Sheet, Text } from '@/ui';

import { PERCENTS } from '../domain/recovery';
import { useChooseRecovery, useRecovery } from './WorkoutContext';

export function RecoverySheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const recovery = useRecovery();
  const choose = useChooseRecovery();
  const options = [...new Set([...PERCENTS, recovery?.percent ?? 0])].sort((a, b) => a - b);
  return (
    <Sheet title={t('hints.recovery')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="subhead" color="textSecondary">
        {t('hints.recoveryNote')}
      </Text>
      <ListGroup>
        {options.map((percent) => (
          <ListRow
            key={percent}
            title={percent === 0 ? t('hints.asBefore') : t('hints.by', { percent })}
            value={percent === recovery?.percent ? '✓' : ''}
            isAction
            onPress={() => {
              choose(percent);
              router.back();
            }}
          />
        ))}
      </ListGroup>
    </Sheet>
  );
}
