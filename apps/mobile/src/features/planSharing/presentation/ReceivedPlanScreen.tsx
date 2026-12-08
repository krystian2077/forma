import { spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { usePlanTexts } from '@/features/plan';
import { pluralForm } from '@/platform/format/plural';
import {
  Appear,
  EmptyState,
  ListGroup,
  makeStyles,
  Note,
  PrimaryButton,
  Sheet,
  Text,
  TextButton,
  useHaptics,
  useTheme,
} from '@/ui';

import type { OpenedPlan, OpenError } from '../application/ports';
import type { PlanSnapshot, SharedDay } from '../domain/snapshot';
import { SharedPlanCard } from './SharedPlanCard';
import { usePlanSharing } from './PlanSharingContext';
import { useAsked } from './usePlanSharing';

function Day({ day }: { readonly day: SharedDay }) {
  const styles = useStyles();
  const { weekdays, amount } = usePlanTexts();
  return (
    <View style={styles.day}>
      <Text variant="bodyRowStrong" accessibilityRole="header">
        {[day.name, weekdays(day.weekdays)].filter(Boolean).join(' · ')}
      </Text>
      {day.items.map((item, index) => (
        <View key={`${index} ${item.name}`} style={styles.item}>
          <Text variant="subhead" color="textBody2" numberOfLines={1} style={styles.name}>
            {item.name}
          </Text>
          <Text variant="subhead" color="textSecondary" style={styles.amount}>
            {amount(item)}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Kept({ skipped }: { readonly skipped: number }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  return (
    <Appear style={styles.kept}>
      <EmptyState
        emphasis="hero"
        symbol="checkmark"
        title={t('planSharing.received.kept')}
        description={t('planSharing.received.keptDetail')}
      >
        <PrimaryButton
          label={t('planSharing.received.showArchive')}
          onPress={() => {
            router.back();
            router.push('/plan/archive');
          }}
        />
        <TextButton label={t('done')} onPress={() => router.back()} />
      </EmptyState>
      {skipped > 0 ? (
        <Note
          text={t(`planSharing.received.skipped.${pluralForm(skipped, i18n.language)}`, {
            count: skipped,
          })}
        />
      ) : null}
    </Appear>
  );
}

function Preview({ snapshot }: { readonly snapshot: PlanSnapshot }) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const sharing = usePlanSharing();
  const [kept, setKept] = useState<{ readonly skipped: number } | null>(null);
  const unknown = sharing.unknownIn(snapshot);
  const all = snapshot.days.reduce((sum, { items }) => sum + items.length, 0);
  const isNothingKnown = all > 0 && unknown === all;
  if (kept) return <Kept skipped={kept.skipped} />;

  const keep = () => {
    const done = sharing.keep(snapshot);
    if (!done.ok) {
      haptics.error();
      return;
    }
    haptics.setSaved();
    setKept(done.value);
  };

  return (
    <Appear style={styles.preview}>
      <SharedPlanCard snapshot={snapshot} />
      <ListGroup>
        {snapshot.days.map((day, index) => (
          <Day key={`${index} ${day.name}`} day={day} />
        ))}
      </ListGroup>
      {isNothingKnown ? (
        <Note tone="warning" text={t('planSharing.received.nothingKnown')} />
      ) : (
        <>
          {unknown > 0 ? (
            <Note
              tone="warning"
              text={t(`planSharing.received.skipped.${pluralForm(unknown, i18n.language)}`, {
                count: unknown,
              })}
            />
          ) : null}
          <PrimaryButton label={t('planSharing.received.keep')} isQuiet onPress={keep} />
          <Text variant="caption" color="textTertiary" align="center">
            {t('planSharing.received.keepNote')}
          </Text>
        </>
      )}
    </Appear>
  );
}

const FAILURES = {
  Offline: { symbol: 'wifi.slash', key: 'offline' },
  Gone: { symbol: 'link', key: 'gone' },
  Unavailable: { symbol: 'exclamationmark.triangle', key: 'unavailable' },
} as const;

function Failure({ error, onRetry }: { readonly error: OpenError; readonly onRetry: () => void }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { symbol, key } = FAILURES[error];
  return (
    <Appear style={styles.failure}>
      <EmptyState
        emphasis="quiet"
        symbol={symbol}
        title={t(`planSharing.received.${key}.title`)}
        description={t(`planSharing.received.${key}.description`)}
      >
        {error === 'Gone' ? null : <TextButton label={t('planSharing.retry')} onPress={onRetry} />}
      </EmptyState>
    </Appear>
  );
}

/** What opens from forma://plan/share/<token>: a look at the plan, then a copy for oneself. */
export function ReceivedPlanScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const { token = '' } = useLocalSearchParams<{ token: string }>();
  const sharing = usePlanSharing();
  const ask = useCallback(() => sharing.open(token), [sharing, token]);
  const { state, retry } = useAsked<OpenedPlan, OpenError>(ask);
  return (
    <Sheet
      title={t('planSharing.received.title')}
      closeLabel={t('close')}
      onClose={() => router.back()}
    >
      {state.kind === 'asking' ? (
        <View style={styles.loading}>
          <ActivityIndicator
            accessibilityLabel={t('planSharing.received.loading')}
            color={colors.textSecondary}
          />
        </View>
      ) : state.kind === 'failed' ? (
        <Failure error={state.error} onRetry={retry} />
      ) : (
        <Preview snapshot={state.value.snapshot} />
      )}
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  loading: { paddingVertical: spacing.x44, alignItems: 'center' },
  preview: { paddingTop: spacing.x6, gap: spacing.x14 },
  day: { paddingHorizontal: spacing.x16, paddingVertical: spacing.x12, gap: spacing.x6 },
  item: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.x10 },
  name: { flexShrink: 1 },
  amount: { flexShrink: 0 },
  kept: { paddingTop: spacing.x20, gap: spacing.x14 },
  failure: { paddingTop: spacing.x20 },
}));
