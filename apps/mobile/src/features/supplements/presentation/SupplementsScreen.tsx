import { effects, layout, radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatLongDate, formatTime } from '@/platform/format/format';
import {
  Appear,
  Card,
  CheckCircle,
  CircleButton,
  EmptyState,
  Glow,
  makeStyles,
  PrimaryButton,
  Ring,
  ScreenTab,
  Text,
  Touchable,
  useHaptics,
} from '@/ui';

import { groupsOf, takenOf, type Group } from '../domain/supplement';
import { AbbrTile } from './AbbrTile';
import { useCabinet, useSupplementStore } from './SupplementContext';
import { Ending, Week } from './SupplementWeek';
import { useSupplementTexts } from './useSupplementTexts';

const RING = 80;
const RING_WIDTH = 9;

type Item = Group['items'][number];

/** The ring, what is left, and the longest row of days. */
function Hero() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { supplements, day } = useCabinet();
  const groups = groupsOf(supplements, day);
  const items = groups.flatMap((group) => group.items.map((item) => ({ ...item, group })));
  const taken = items.filter(({ at }) => at !== null).length;
  const next = items.find(({ at }) => at === null);
  const lately = supplements.map((one) => takenOf(one, day));
  const taken28 = lately.reduce((sum, one) => sum + one.taken, 0);
  const due28 = lately.reduce((sum, one) => sum + one.due, 0);
  const count = `${taken}/${items.length}`;
  const title = next
    ? t('supplements.left', { name: next.supplement.name })
    : t(items.length > 0 ? 'supplements.all' : 'supplements.nothingToday');
  const when = next ? t(`supplements.when.${next.group.when}`).toLowerCase() : '';
  const time = next?.supplement.time;
  const detail = [when, time ? t('supplements.about', { time }) : ''].filter(Boolean).join(', ');
  return (
    <Card cornerRadius={radius.cardHero} style={styles.hero}>
      <Glow opacity={effects.glow.medium} style={styles.glow} />
      <View>
        <Ring
          diameter={RING}
          thickness={RING_WIDTH}
          progress={items.length === 0 ? 1 : taken / items.length}
          accessibilityLabel={t('supplements.taken', { taken, all: items.length })}
        />
        <View style={styles.inside} accessibilityElementsHidden>
          <Text variant="headline" maxFontSizeMultiplier={1.2}>
            {count}
          </Text>
        </View>
      </View>
      <View accessible style={styles.texts}>
        <Text variant="headline">{title}</Text>
        {detail ? (
          <Text variant="subhead" color="textSecondary">
            {detail}
          </Text>
        ) : null}
        {due28 > 0 ? (
          <Text variant="footnoteStrong" color="accent">
            {t('supplements.lately', { taken: taken28, due: due28 })}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

function Row({ item: { supplement, at } }: { readonly item: Item }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const store = useSupplementStore();
  const { day } = useCabinet();
  const { dose } = useSupplementTexts();
  const { id, name, abbr, color } = supplement;
  const detail = [
    dose(supplement),
    at === null ? '' : t('supplements.takenAt', { time: formatTime(at) }),
  ]
    .filter(Boolean)
    .join(' · ');
  const toggle = () => {
    if (store.toggle(id, day.date.toString())) haptics.setSaved();
    else haptics.selection();
  };
  return (
    <Card style={styles.row}>
      <Touchable
        accessibilityLabel={`${name}, ${detail}`}
        scale="card"
        onPress={() => router.push({ pathname: '/supplements/[id]', params: { id } })}
        style={styles.open}
      >
        <AbbrTile abbr={abbr} color={color} />
        <View style={styles.texts}>
          <Text variant="bodyRowStrong" color={at === null ? 'text' : 'textSecondary'}>
            {name}
          </Text>
          <Text variant="footnote" color="textSecondary">
            {detail}
          </Text>
        </View>
      </Touchable>
      <Touchable
        accessibilityRole="checkbox"
        accessibilityLabel={t('supplements.take', { name })}
        accessibilityState={{ checked: at !== null }}
        hitSlop={10}
        onPress={toggle}
      >
        <CheckCircle isChecked={at !== null} />
      </Touchable>
    </Card>
  );
}

function GroupOf({ group: { when, items } }: { readonly group: Group }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const time = items[0]?.supplement.time ?? '';
  return (
    <View style={styles.group}>
      <View style={styles.label}>
        <Text variant="footnoteStrong" color="textTertiary" accessibilityRole="header" isUppercase>
          {t(`supplements.when.${when}`)}
        </Text>
        <Text variant="footnote" color="textTertiary">
          {time}
        </Text>
      </View>
      {items.map((item) => (
        <Row key={item.supplement.id} item={item} />
      ))}
    </View>
  );
}

/** Suplementy: the fourth tab, as long as the module is on. */
export function SupplementsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { supplements, day } = useCabinet();
  const add = () => router.push('/supplements/edit');
  return (
    <ScreenTab
      title={t('tabs.supplements')}
      eyebrow={formatLongDate(day.date)}
      hasGlow={false}
      action={
        <CircleButton symbol="plus" accessibilityLabel={t('supplements.add')} onPress={add} />
      }
    >
      {supplements.length === 0 ? (
        <View style={styles.none}>
          <EmptyState
            symbol="pills.fill"
            title={t('supplements.none')}
            description={t('supplements.noneNote')}
          >
            <PrimaryButton label={t('supplements.add')} onPress={add} />
          </EmptyState>
        </View>
      ) : (
        <>
          <Appear style={styles.first}>
            <Hero />
          </Appear>
          {groupsOf(supplements, day).map((group, index) => (
            <Appear key={group.when} index={index + 1}>
              <GroupOf group={group} />
            </Appear>
          ))}
          <Week />
          <Ending />
          <Text variant="footnote" color="textTertiary" style={styles.ending}>
            {t('supplements.safety')}
          </Text>
        </>
      )}
    </ScreenTab>
  );
}

const useStyles = makeStyles(() => ({
  first: { marginTop: spacing.x16 },
  none: { marginTop: 60 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x18,
    padding: spacing.x18,
    overflow: 'hidden',
  },
  glow: { position: 'absolute', left: -60, top: -60, width: 260, height: 220 },
  inside: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, minWidth: 0, gap: spacing.x4 },
  group: { marginTop: spacing.x20, gap: spacing.x8 },
  label: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: layout.titleInset,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.x16 },
  open: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    padding: spacing.x14,
  },
  ending: { marginTop: spacing.x10, marginHorizontal: layout.titleInset },
}));
