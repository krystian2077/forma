import { settingsIconColors, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useAccountScope } from '@/composition/AccountScopeContext';
import { useBackup } from '@/composition/useBackup';
import { useExport } from '@/composition/useExport';
import { useEnter } from '@/features/account';
import { pluralForm } from '@/platform/format/plural';
import type { Synchronizer } from '@/features/sync';
import {
  Card,
  IconSquare,
  ListRow,
  makeStyles,
  ScreenPush,
  SettingsGroup,
  Symbol,
  Text,
  TextButton,
} from '@/ui';

import { FlagRow } from './SettingRows';

type Copy = 'running' | 'done' | 'stuck' | 'waiting' | 'signedOut' | 'failed';

function copyOf({ isRunning, last, stuck }: ReturnType<Synchronizer['current']>): Copy {
  if (isRunning || last === null) return 'running';
  if (last === 'Done') return stuck > 0 ? 'stuck' : 'done';
  if (last === 'SignedOut') return 'signedOut';
  return last === 'Offline' || last === 'Stopped' ? 'waiting' : 'failed';
}

/** K5 SyncBlad: never an alert, only this row. */
function CopyRow({ sync }: { readonly sync: Synchronizer }) {
  const { t, i18n } = useTranslation();
  const enter = useEnter();
  const status = useSyncExternalStore(sync.subscribe, sync.current);
  const copy = copyOf(status);
  const hasTrouble = copy === 'failed' || copy === 'signedOut' || copy === 'stuck';
  const color = hasTrouble ? settingsIconColors.rest : settingsIconColors.summary;
  const action =
    copy === 'signedOut'
      ? { label: t('account.signInAgain'), onPress: () => void enter() }
      : copy === 'failed' || copy === 'waiting'
        ? { label: t('account.tryAgain'), onPress: () => sync.request() }
        : null;
  return (
    <ListRow
      title={t('account.copy')}
      subtitle={
        copy === 'stuck'
          ? t(`account.copyState.stuck.${pluralForm(status.stuck, i18n.language)}`, {
              count: status.stuck,
            })
          : t(`account.copyState.${copy}`)
      }
      icon={
        <IconSquare
          symbol={hasTrouble ? 'exclamationmark.triangle' : 'arrow.triangle.2.circlepath'}
          color={color}
        />
      }
      control={action ? <TextButton {...action} /> : null}
    />
  );
}

function useBackupText(state: ReturnType<typeof useBackup>['state']): string | null {
  const { t } = useTranslation();
  if (state.kind === 'restored') return t('account.restored', { count: state.restored.sessions });
  if (state.kind === 'notABackup') return t('account.notABackup');
  if (state.kind === 'notSynced') return t('account.notSynced');
  return state.kind === 'failed' ? t('account.backupFailed') : null;
}

function YourData() {
  const { t } = useTranslation();
  const { share, hasFailed } = useExport();
  const backup = useBackup();
  const result = useBackupText(backup.state);
  return (
    <SettingsGroup title={t('account.data')}>
      <ListRow
        title={t('account.export')}
        {...(hasFailed ? { subtitle: t('account.exportFailed') } : {})}
        icon={<IconSquare symbol="arrow.down.to.line" color={settingsIconColors.account} />}
        value="CSV"
        onPress={share}
      />
      <ListRow
        title={t('account.backup')}
        subtitle={t('account.backupDetail')}
        icon={<IconSquare symbol="doc.on.doc" color={settingsIconColors.account} />}
        onPress={backup.save}
      />
      <ListRow
        title={t('account.restore')}
        subtitle={result ?? t('account.restoreDetail')}
        icon={<IconSquare symbol="arrow.uturn.backward" color={settingsIconColors.account} />}
        onPress={backup.bringBack}
      />
    </SettingsGroup>
  );
}

/** D12 Konto. TODO(krystian): the privacy policy and the terms. Importing CSV comes later (R-71). */
export function AccountScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { active, scope } = useAccountScope();
  const [isLeaving, setLeaving] = useState(false);
  const signOut = () => {
    setLeaving(true);
    void active.signOut();
  };
  return (
    <ScreenPush title={t('settings.account')} backLabel={t('back')}>
      <Card style={styles.card}>
        <View style={styles.logo}>
          <Symbol name="apple.logo" size={22} />
        </View>
        <View style={styles.texts}>
          <Text variant="bodyRowStrong">{t('account.apple')}</Text>
          <Text variant="footnote" color="textSecondary">
            {t('account.noPassword')}
          </Text>
        </View>
      </Card>
      {scope ? (
        <SettingsGroup title={t('account.sync')}>
          <CopyRow sync={scope.sync} />
        </SettingsGroup>
      ) : null}
      <YourData />
      <SettingsGroup title={t('account.privacy')}>
        <FlagRow id="crashReports" settingKey="privacy.crashReports" />
      </SettingsGroup>
      <SettingsGroup>
        <ListRow
          title={t('account.signOut')}
          subtitle={t('account.signOutDetail')}
          icon={
            <IconSquare
              symbol="rectangle.portrait.and.arrow.right"
              color={settingsIconColors.accessibility}
            />
          }
          isAction
          {...(isLeaving ? {} : { onPress: signOut })}
        />
        <ListRow
          title={t('account.remove')}
          subtitle={t('account.removeDetail')}
          icon={<IconSquare symbol="trash" color={settingsIconColors.warmup} />}
          onPress={() => router.push('/settings/remove-account')}
        />
      </SettingsGroup>
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x14,
    marginTop: spacing.x14,
    padding: spacing.x16,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: spacing.x2 },
}));
