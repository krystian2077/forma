import { effects, settingsIconColors, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useModule } from '@/composition/modules';
import { useHistory, useHistoryVersion } from '@/features/history';
import { formatNumber, formatShortDate, formatSince } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';
import {
  AccentSurface,
  Card,
  Glow,
  IconSquare,
  ListRow,
  makeStyles,
  ScreenPush,
  SettingsGroup,
  Symbol,
  Text,
} from '@/ui';

import { useBodyWeight, useCircumferences, useProfile } from './ProfileContext';

const AVATAR = 92;
const GLOW = 260;
const GRAMS_IN_TON = 1_000_000;
const GRAMS = 1000;
const MM_IN_CM = 10;

function Avatar() {
  const styles = useStyles();
  return (
    <View style={styles.avatar}>
      <Glow opacity={effects.glow.medium} style={styles.glow} />
      <AccentSurface cornerRadius={AVATAR / 2} sheen="strong" style={styles.circle}>
        <Symbol name="person.fill" size={40} color="onAccent" />
      </AccentSurface>
    </View>
  );
}

/** Counted from what was trained, so nothing has to be kept apart. */
function useTotals() {
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  return useMemo(() => {
    const workouts = version >= 0 ? repository.workouts() : [];
    const beaten = [...repository.knownFingerprints().keys()].reduce(
      (sum, id) => sum + records.of(id).events.length,
      0,
    );
    const grams = workouts.reduce((sum, workout) => sum + workout.grams, 0);
    return { workouts: workouts.length, tons: grams / GRAMS_IN_TON, records: beaten };
  }, [repository, records, version]);
}

function Totals() {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const { isEnabled: hasRecords } = useModule('records');
  const { workouts, tons, records } = useTotals();
  const form = (count: number) => pluralForm(count, i18n.language);
  const tiles = [
    { value: String(workouts), label: t(`me.workouts.${form(workouts)}`) },
    { value: `${formatNumber(tons, { maxDecimals: 1 })}\u00a0t`, label: t('me.lifted') },
    ...(hasRecords ? [{ value: String(records), label: t(`me.records.${form(records)}`) }] : []),
  ];
  return (
    <Card style={styles.totals}>
      {tiles.map(({ value, label }) => (
        <View key={label} accessible accessibilityLabel={`${value} ${label}`} style={styles.total}>
          <Text variant="title3">{value}</Text>
          <Text variant="caption" color="textSecondary">
            {label}
          </Text>
        </View>
      ))}
    </Card>
  );
}

function MyData() {
  const { t } = useTranslation();
  const router = useRouter();
  const profile = useProfile();
  const last = useBodyWeight().at(-1);
  const measured = new Set(useCircumferences().map(({ part }) => part)).size;
  // Before the first pull there is nothing to change yet.
  if (!profile) return null;
  const { heightMm, goal } = profile;
  return (
    <SettingsGroup title={t('me.data')}>
      <ListRow
        title={t('me.height')}
        icon={<IconSquare symbol="ruler" color={settingsIconColors.language} />}
        value={heightMm ? `${Math.round(heightMm / MM_IN_CM)}\u00a0cm` : t('me.none')}
        onPress={() => router.push('/me/height')}
      />
      <ListRow
        title={t('me.weight')}
        {...(last ? { subtitle: t('me.weighed', { date: formatShortDate(last.date) }) } : {})}
        icon={<IconSquare symbol="scalemass.fill" color={settingsIconColors.account} />}
        value={last ? `${formatNumber(last.grams / GRAMS)}\u00a0kg` : t('me.none')}
        onPress={() => router.push('/me/weight')}
      />
      <ListRow
        title={t('me.circumferences')}
        icon={<IconSquare symbol="ruler" color={settingsIconColors.account} />}
        {...(measured > 0 ? { value: t('me.measured', { count: measured }) } : {})}
        onPress={() => router.push('/me/circumferences')}
      />
      <ListRow
        title={t('me.goal')}
        icon={<IconSquare symbol="target" color={settingsIconColors.reminders} />}
        value={goal ? t(`me.goals.${goal}`) : t('me.none')}
        onPress={() => router.push('/me/goal')}
      />
    </SettingsGroup>
  );
}

/** Moje: what modules add to Ja; gone with the last of them. */
function Mine() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isEnabled: hasBody } = useModule('body');
  const { isEnabled: hasRecords } = useModule('records');
  const { isEnabled: hasRecipes } = useModule('recipes');
  if (!hasBody && !hasRecords && !hasRecipes) return null;
  return (
    <SettingsGroup title={t('me.mine')}>
      {hasBody ? (
        <ListRow
          title={t('physique.title')}
          subtitle={t('physique.row')}
          icon={<IconSquare symbol="figure.stand" color={settingsIconColors.account} />}
          onPress={() => router.push('/me/body')}
        />
      ) : null}
      {hasRecords ? (
        <ListRow
          title={t('modules.records.name')}
          icon={<IconSquare symbol="trophy.fill" color={settingsIconColors.reminders} />}
          onPress={() => router.push('/history/records')}
        />
      ) : null}
      {hasRecipes ? (
        <ListRow
          title={t('modules.recipes.name')}
          icon={<IconSquare symbol="fork.knife" color={settingsIconColors.units} />}
          onPress={() => router.push('/recipes')}
        />
      ) : null}
    </SettingsGroup>
  );
}

/** D1 Ja. */
export function MeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const profile = useProfile();
  return (
    <ScreenPush
      title=""
      backLabel={t('back')}
      {...(profile
        ? { action: { label: t('history.edit'), onPress: () => router.push('/me/name') } }
        : {})}
    >
      <Avatar />
      <Text variant="title2" align="center" accessibilityRole="header">
        {profile?.name || t('me.noName')}
      </Text>
      {profile ? (
        <Text variant="subhead" color="textSecondary" align="center">
          {t('me.since', { date: formatSince(profile.since) })}
        </Text>
      ) : null}
      <Totals />
      <MyData />
      <Mine />
      <SettingsGroup>
        <ListRow
          title={t('settings.title')}
          icon={<IconSquare symbol="gearshape.fill" color={settingsIconColors.accessibility} />}
          onPress={() => router.push('/settings')}
        />
        <ListRow
          title={t('settings.account')}
          icon={<IconSquare symbol="icloud.fill" color={settingsIconColors.account} />}
          onPress={() => router.push('/settings/account')}
        />
      </SettingsGroup>
      <Text variant="footnote" color="textTertiary" align="center" style={styles.footer}>
        {t('me.where')}
      </Text>
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  avatar: { alignItems: 'center', justifyContent: 'center', marginBottom: spacing.x10 },
  glow: { position: 'absolute', width: GLOW, height: GLOW },
  circle: { width: AVATAR, height: AVATAR, alignItems: 'center', justifyContent: 'center' },
  totals: { flexDirection: 'row', marginTop: spacing.x16, paddingVertical: spacing.x16 },
  total: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.x2,
    borderLeftWidth: 0.5,
    borderLeftColor: colors.separator,
  },
  footer: { marginTop: spacing.x16 },
}));
