import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatShortDate } from '@/platform/format/format';
import {
  badgeShelf,
  kilograms,
  useHistory,
  useHistoryTexts,
  useHistoryVersion,
  type ShelfBadge,
} from '@/features/history';
import {
  Card,
  ListGroup,
  makeStyles,
  ScreenPush,
  SectionHeader,
  Segmented,
  Text,
  Touchable,
} from '@/ui';

const SWITCH_WIDTH = 190;
const NBSP = ' ';

function Badge({ badge }: { readonly badge: ShelfBadge }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { badge: nameOf, badgeMark } = useHistoryTexts();
  const { isEarned, count } = badge;
  const mark = count > 1 ? `×${count}` : badgeMark(badge);
  const state = t(isEarned ? 'badges.earned' : 'badges.notYet');
  return (
    <View
      accessible
      accessibilityLabel={`${nameOf(badge)}, ${mark}, ${state}`}
      style={styles.badge}
    >
      <View style={[styles.mark, isEarned && styles.earned]}>
        <Text variant="subheadStrong" color={isEarned ? 'onAccent' : 'textQuaternary'}>
          {mark}
        </Text>
      </View>
      <Text variant="captionStrong" color={isEarned ? 'text' : 'textTertiary'} align="center">
        {nameOf(badge)}
      </Text>
    </View>
  );
}

function Badges() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { repository } = useHistory();
  const version = useHistoryVersion();
  const shelf = useMemo(
    () => badgeShelf(version >= 0 ? repository.badges() : []),
    [repository, version],
  );
  const earned = shelf.filter(({ isEarned }) => isEarned).length;
  return (
    <View style={styles.section}>
      <SectionHeader
        title={t('badges.title')}
        detail={t('workout.doneOf', { done: earned, all: shelf.length })}
      />
      <Card cornerRadius={radius.setGrid} style={styles.shelf}>
        {shelf.map((badge) => (
          <Badge key={`${badge.kind} ${badge.level}`} badge={badge} />
        ))}
      </Card>
    </View>
  );
}

type Kind = 'weight' | 'reps';

function useRows(kind: Kind) {
  const { t } = useTranslation();
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  return useMemo(() => {
    const ids = version >= 0 ? [...repository.knownFingerprints().keys()] : [];
    return ids
      .flatMap((id) => {
        const { heaviest, most } = records.of(id);
        // The most repetitions ever; with equal ones the heavier weight, which comes first.
        const many = most.reduce<(typeof most)[number] | null>(
          (best, lift) => (best && best.reps >= lift.reps ? best : lift),
          null,
        );
        const lift = kind === 'weight' ? heaviest : many;
        if (!lift) return [];
        const weight = `${kilograms(lift.grams)}${NBSP}kg`;
        const reps = `${lift.reps}${NBSP}${t('workout.grid.reps')}`;
        const both = lift.grams === 0 ? reps : `${reps}${NBSP}×${NBSP}${weight}`;
        const text = kind === 'weight' ? weight : both;
        return [{ id, name: repository.nameOf(id), date: lift.date, text }];
      })
      .sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
  }, [repository, records, version, kind, t]);
}

function Records() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const [kind, setKind] = useState<Kind>('weight');
  const rows = useRows(kind);
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text variant="headline" accessibilityRole="header">
          {t('history.records')}
        </Text>
        <Segmented
          accessibilityLabel={t('history.measure')}
          width={SWITCH_WIDTH}
          value={kind}
          onChange={setKind}
          options={[
            { value: 'weight', label: t('history.weight') },
            { value: 'reps', label: t('history.allReps') },
          ]}
        />
      </View>
      <ListGroup>
        {rows.map(({ id, name, date, text }) => (
          <Touchable
            key={id}
            accessibilityLabel={`${name}, ${text}, ${formatShortDate(date)}`}
            scale="card"
            onPress={() => router.push({ pathname: '/exercise/[id]', params: { id } })}
            style={styles.row}
          >
            <View style={styles.texts}>
              <Text>{name}</Text>
              <Text variant="footnote" color="textSecondary">
                {formatShortDate(date)}
              </Text>
            </View>
            <Text variant="body" color="record">
              {text}
            </Text>
          </Touchable>
        ))}
      </ListGroup>
    </View>
  );
}

/** C4 Rekordy. "Najbliżej rekordu" has neither a mockup nor a rule (D-41). */
export function RecordsScreen() {
  const { t } = useTranslation();
  return (
    <ScreenPush title={t('history.recordsTitle')} backLabel={t('back')}>
      <Badges />
      <Records />
    </ScreenPush>
  );
}

const MARK = 64;

const useStyles = makeStyles(({ colors }) => ({
  section: { marginTop: spacing.x18, gap: spacing.x12 },
  shelf: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.x10,
    paddingVertical: spacing.x18,
    rowGap: spacing.x18,
  },
  badge: { width: '33.3%', alignItems: 'center', gap: spacing.x8, paddingHorizontal: 3 },
  mark: {
    minWidth: MARK,
    paddingHorizontal: spacing.x6,
    height: MARK,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  earned: { backgroundColor: colors.accent },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.x4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x12,
  },
  texts: { flex: 1, gap: spacing.x2 },
}));
