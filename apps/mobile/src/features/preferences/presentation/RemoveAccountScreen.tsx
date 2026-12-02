import { radius, settingsIconColors, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useAccountScope } from '@/composition/AccountScopeContext';
import type { GatewayError } from '@/features/account';
import { useBackup } from '@/composition/useBackup';
import {
  Card,
  IconSquare,
  ListGroup,
  ListRow,
  makeStyles,
  ScreenFooter,
  ScreenPush,
  Symbol,
  Text,
  TextButton,
  Touchable,
  useHaptics,
  type SymbolName,
} from '@/ui';

const GONE = ['account', 'plans', 'apple'] as const;
const MARK = 16;

interface LineProps {
  readonly symbol: SymbolName;
  readonly color: 'danger' | 'success';
  readonly text: string;
}

function Line({ symbol, color, text }: LineProps) {
  const styles = useStyles();
  return (
    <View style={styles.line}>
      <Symbol name={symbol} size={MARK} color={color} />
      <Text variant="paragraph" color="textBody2" style={styles.grow}>
        {text}
      </Text>
    </View>
  );
}

/** The server first: a phone cleared of an account that still exists would be the worse mistake. */
function useRemoval() {
  const haptics = useHaptics();
  const { active, scope } = useAccountScope();
  const [state, setState] = useState<'asking' | 'removing' | GatewayError>('asking');
  const remove = async () => {
    if (!scope || state === 'removing') return;
    setState('removing');
    const result = await scope.remover.remove();
    if (result.ok) {
      await active.eraseAndSignOut();
      return;
    }
    haptics.error();
    setState(result.error);
  };
  return { state, remove: () => void remove() };
}

/** D13 UsunKonto. */
export function RemoveAccountScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { state, remove } = useRemoval();
  const { save: share } = useBackup();
  const isRemoving = state === 'removing';
  return (
    <ScreenPush
      title={t('account.removeTitle')}
      backLabel={t('back')}
      footer={
        <ScreenFooter>
          {state === 'asking' || isRemoving ? null : (
            <Text variant="footnote" color="textSecondary" align="center">
              {t(`account.removeError.${state}`)}
            </Text>
          )}
          <Touchable
            accessibilityLabel={t('account.removeForever')}
            accessibilityState={{ disabled: isRemoving, busy: isRemoving }}
            disabled={isRemoving}
            scale="primary"
            onPress={remove}
            style={styles.button}
          >
            <Text variant="body" color="white">
              {t(isRemoving ? 'account.removing' : 'account.removeForever')}
            </Text>
          </Touchable>
          <TextButton label={t('account.stay')} onPress={() => router.back()} />
        </ScreenFooter>
      }
    >
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t('account.irreversible')}
      </Text>
      <Card style={styles.card}>
        <Text variant="footnoteStrong" color="textTertiary" isUppercase>
          {t('account.willRemove')}
        </Text>
        {GONE.map((what) => (
          <Line key={what} symbol="xmark" color="danger" text={t(`account.gone.${what}`)} />
        ))}
        <Text variant="footnoteStrong" color="textTertiary" isUppercase>
          {t('account.willStay')}
        </Text>
        <Line symbol="checkmark" color="success" text={t('account.health')} />
      </Card>
      <View style={styles.copy}>
        <ListGroup>
          <ListRow
            title={t('account.firstExport')}
            subtitle={t('account.firstExportDetail')}
            icon={<IconSquare symbol="icloud.fill" color={settingsIconColors.account} />}
            onPress={share}
          />
        </ListGroup>
      </View>
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  card: { marginTop: spacing.x16, padding: spacing.x16, gap: spacing.x12 },
  line: { flexDirection: 'row', gap: spacing.x12 },
  grow: { flex: 1 },
  copy: { marginTop: spacing.x12 },
  button: {
    minHeight: 56,
    borderRadius: radius.button,
    borderCurve: 'continuous',
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
