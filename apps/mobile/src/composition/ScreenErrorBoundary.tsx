import { spacing } from '@forma/design';
import { useContext, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState, makeStyles, PrimaryButton } from '@/ui';

import { ContainerContext } from './ContainerProvider';

interface ScreenErrorBoundaryProps {
  readonly error: Error;
  readonly retry: () => Promise<void>;
}

/**
 * Replaces one broken screen; the rest of the app keeps working. Exported by every route as
 * `ErrorBoundary`. It may also stand above all providers, so it asks for none of them.
 */
export function ScreenErrorBoundary({ error, retry }: ScreenErrorBoundaryProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const errors = useContext(ContainerContext)?.errors;
  useEffect(() => errors?.report(error), [errors, error]);
  return (
    <View style={styles.screen}>
      <EmptyState
        symbol="exclamationmark.triangle"
        title={t('error.title')}
        description={t('error.description')}
      >
        <PrimaryButton label={t('error.retry')} onPress={() => void retry()} />
      </EmptyState>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.x20,
    backgroundColor: colors.bg,
  },
}));
