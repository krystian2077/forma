import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { usePlan } from '@/features/plan';
import { IconSquare, ListGroup, ListRow, makeStyles } from '@/ui';

/** "Udostępnij plan" under the plan, while there is a day to share. */
export function ShareRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const days = usePlan()?.days.length ?? 0;
  if (days === 0) return null;
  return (
    <View style={styles.row}>
      <ListGroup>
        <ListRow
          title={t('planSharing.open')}
          subtitle={t('planSharing.openDetail')}
          icon={<IconSquare symbol="square.and.arrow.up" size={36} />}
          onPress={() => router.push('/plan/share')}
        />
      </ListGroup>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { marginTop: spacing.x20 },
}));
