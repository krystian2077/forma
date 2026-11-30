import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Appear, makeStyles, Text } from '@/ui';

/** Between signing in and the first answer of the server, which is a moment. */
export function LoadingScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.screen}>
      <Appear index={6}>
        <Text variant="subhead" color="textSecondary" align="center">
          {t('onboarding.loading')}
        </Text>
      </Appear>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center' },
}));
