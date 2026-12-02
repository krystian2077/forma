import { settingsIconColors, spacing } from '@forma/design';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { TilesOf } from '@/features/history';
import { formatDayMonth } from '@/platform/format/format';
import {
  Card,
  IconSquare,
  ListRow,
  makeStyles,
  ScreenPush,
  SettingsGroup,
  SettingsSectionLabel,
  Text,
  Touchable,
} from '@/ui';

import { canBackfill, endOf, lastDays, takenOf, type Supplement } from '../domain/supplement';
import { AbbrTile } from './AbbrTile';
import { useCabinet, useSupplementStore } from './SupplementContext';
import { useSupplementTexts } from './useSupplementTexts';

const SHOWN = 28;
const WEEK = 7;
const DOT = 26;

function Dots({ supplement }: { readonly supplement: Supplement }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useSupplementStore();
  const { day } = useCabinet();
  const days = lastDays([supplement], day, SHOWN);
  const weeks = Array.from({ length: SHOWN / WEEK }, (_, index) =>
    days.slice(index * WEEK, (index + 1) * WEEK),
  );
  return (
    <Card style={styles.dots}>
      {weeks.map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map(({ date, due, taken }) => {
            const style = [styles.dot, due > 0 && styles.due, taken > 0 && styles.taken];
            if (due === 0 || !canBackfill(date, day.date))
              return <View key={date.toString()} style={style} />;
            const state = t(taken > 0 ? 'supplements.dayTaken' : 'supplements.dayNot');
            return (
              <Touchable
                key={date.toString()}
                accessibilityLabel={`${formatDayMonth(date)}, ${state}`}
                accessibilityHint={t('supplements.backfillHint')}
                feedback="selection"
                hitSlop={6}
                onPress={() => store.toggle(supplement.id, date.toString())}
                style={style}
              />
            );
          })}
        </View>
      ))}
    </Card>
  );
}

function Content({ supplement }: { readonly supplement: Supplement }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const router = useRouter();
  const { day } = useCabinet();
  const { dose, servings } = useSupplementTexts();
  const { id, name, abbr, color, days, time, left, note } = supplement;
  const month = lastDays([supplement], day, day.date.day);
  const taken = month.filter((one) => one.taken > 0).length;
  const due = month.filter((one) => one.due > 0).length;
  const end = endOf(supplement, day);
  const lately = takenOf(supplement, day);
  const detail = [dose(supplement), t(`supplements.days.${days}`).toLowerCase(), time]
    .filter(Boolean)
    .join(' · ');
  return (
    <ScreenPush
      title={name}
      backLabel={t('back')}
      action={{
        label: t('history.edit'),
        onPress: () => router.push({ pathname: '/supplements/edit', params: { id } }),
      }}
    >
      <View style={styles.head}>
        <AbbrTile abbr={abbr} color={color} size={56} />
        <Text variant="subhead" color="textSecondary" style={styles.grow}>
          {detail}
        </Text>
      </View>
      <View style={styles.tiles}>
        <TilesOf
          tiles={[
            {
              label: t('supplements.fourWeeksShort'),
              value: String(lately.taken),
              unit: t('supplements.of', { count: lately.due }),
            },
            {
              label: t('supplements.month'),
              value: String(taken),
              unit: t('supplements.of', { count: due }),
            },
          ]}
        />
      </View>
      <View style={styles.label}>
        <SettingsSectionLabel title={t('supplements.fourWeeks')} />
      </View>
      <Dots supplement={supplement} />
      {left === null ? null : (
        <SettingsGroup title={t('supplements.package')}>
          <ListRow
            title={servings(left)}
            subtitle={end ? t('supplements.endsAbout', { date: formatDayMonth(end) }) : ''}
            icon={<IconSquare symbol="shippingbox.fill" color={settingsIconColors.rest} />}
          />
        </SettingsGroup>
      )}
      {note ? (
        <SettingsGroup title={t('supplements.note')}>
          <Text variant="paragraph" color="textBody2" style={styles.note}>
            {note}
          </Text>
        </SettingsGroup>
      ) : null}
    </ScreenPush>
  );
}

/** SuplementSzczegoly. */
export function SupplementScreen() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const supplement = useCabinet().supplements.find((one) => one.id === id);
  const isGone = supplement === undefined;
  useFocusEffect(
    useCallback(() => {
      if (isGone) router.back();
    }, [isGone, router]),
  );
  return supplement ? <Content supplement={supplement} /> : null;
}

const useStyles = makeStyles(({ colors }) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.x14, marginTop: spacing.x12 },
  grow: { flex: 1 },
  label: { marginTop: spacing.x20 },
  tiles: { marginTop: spacing.x16 },
  dots: { marginTop: spacing.x8, padding: spacing.x16, gap: spacing.x10 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: 'transparent' },
  due: { backgroundColor: colors.fill2 },
  taken: { backgroundColor: colors.accent },
  note: { padding: spacing.x16 },
}));
