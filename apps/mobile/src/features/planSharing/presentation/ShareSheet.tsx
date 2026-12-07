import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { useModule } from '@/composition/modules';
import { copyText, shareLink } from '@/platform/files/shareLink';
import {
  Appear,
  makeStyles,
  PrimaryButton,
  QrCode,
  QrPlaceholder,
  SecondaryButton,
  Sheet,
  Symbol,
  Text,
  TextButton,
  useAnnouncement,
  useHaptics,
  useTheme,
} from '@/ui';

import type { ShareError, SharedLink } from '../application/ports';
import type { PlanSnapshot } from '../domain/snapshot';
import { SharedPlanCard } from './SharedPlanCard';
import { usePlanSharing } from './PlanSharingContext';
import { useAsked, type Asked } from './usePlanSharing';

const COPIED_FOR_MS = 1600;
const FAILURE_SYMBOL = 32;

type LinkState = Asked<SharedLink, ShareError | 'NoPlan'>;

function Code({ state, name }: { readonly state: LinkState; readonly name: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (state.kind === 'answered') {
    return (
      <Appear>
        <QrCode value={state.value.url} accessibilityLabel={t('planSharing.qr', { name })} />
      </Appear>
    );
  }
  return (
    <QrPlaceholder>
      {state.kind === 'asking' ? (
        <ActivityIndicator
          accessibilityLabel={t('planSharing.making')}
          color={colors.textSecondary}
        />
      ) : (
        <Symbol
          name={state.error === 'Offline' ? 'wifi.slash' : 'exclamationmark.triangle'}
          size={FAILURE_SYMBOL}
          color="textSecondary"
        />
      )}
    </QrPlaceholder>
  );
}

const FAILURES = {
  Offline: 'planSharing.offline',
  TooMany: 'planSharing.tooMany',
  Unavailable: 'planSharing.unavailable',
  NoPlan: 'planSharing.unavailable',
} as const;

/** "Kopiuj link" says "Skopiowano" for a moment, as the system does. */
function useCopied(): readonly [boolean, () => void] {
  const [isCopied, setIsCopied] = useState(false);
  useEffect(() => {
    if (!isCopied) return undefined;
    const timer = setTimeout(() => setIsCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);
  return [isCopied, () => setIsCopied(true)];
}

function Sharing({ snapshot }: { readonly snapshot: PlanSnapshot }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const sharing = usePlanSharing();
  const ask = useCallback(() => sharing.link(), [sharing]);
  const { state, retry } = useAsked(ask);
  const [isCopied, markCopied] = useCopied();
  useAnnouncement(isCopied ? t('planSharing.copied') : null);
  const link = state.kind === 'answered' ? state.value : null;

  const copy = () => {
    if (!link) return;
    void copyText(link.url).then((wasCopied) => {
      if (!wasCopied) return;
      haptics.selection();
      markCopied();
    });
  };
  const send = () => {
    if (link) void shareLink(link.url, t('planSharing.message', { name: snapshot.name }));
  };

  return (
    <View style={styles.body}>
      <SharedPlanCard snapshot={snapshot} />
      <View style={styles.code}>
        <Code state={state} name={snapshot.name} />
        {state.kind === 'failed' ? (
          <Appear style={styles.failure}>
            <Text variant="footnote" color="textSecondary" align="center">
              {t(FAILURES[state.error])}
            </Text>
            {state.error === 'TooMany' ? null : (
              <TextButton label={t('planSharing.retry')} onPress={retry} />
            )}
          </Appear>
        ) : (
          <Text variant="footnote" color="textSecondary" align="center">
            {t('planSharing.scan')}
          </Text>
        )}
      </View>
      <View style={styles.buttons}>
        <SecondaryButton
          label={isCopied ? t('planSharing.copied') : t('planSharing.copy')}
          {...(isCopied ? { symbol: 'checkmark' as const } : {})}
          isDisabled={!link}
          onPress={copy}
          style={styles.button}
        />
        <PrimaryButton
          label={t('planSharing.send')}
          isDisabled={!link}
          onPress={send}
          style={styles.button}
        />
      </View>
      <Text variant="caption" color="textTertiary" align="center">
        {t('planSharing.note')}
      </Text>
    </View>
  );
}

/** UdostepnijPlan: the plan as a link and a code. Only with the module on. */
export function ShareSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const sharing = usePlanSharing();
  const { isEnabled } = useModule('planSharing');
  // Read once: the plan does not change under an open sheet.
  const snapshot = useMemo(() => sharing.snapshot(), [sharing]);
  return (
    <Sheet title={t('planSharing.title')} closeLabel={t('close')} onClose={() => router.back()}>
      {isEnabled && snapshot ? <Sharing snapshot={snapshot} /> : null}
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  body: { paddingTop: spacing.x6 },
  code: { marginTop: spacing.x18, alignItems: 'center', gap: spacing.x10 },
  failure: { alignItems: 'center', gap: spacing.x2, paddingHorizontal: spacing.x20 },
  buttons: {
    marginTop: spacing.x16,
    marginBottom: spacing.x12,
    flexDirection: 'row',
    gap: spacing.x10,
  },
  button: { flex: 1 },
}));
