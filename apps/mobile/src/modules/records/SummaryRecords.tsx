import { radius, spacing } from '@forma/design';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SummarySection, useHistoryTexts, useSummary } from '@/features/history';
import { useSetting } from '@/features/settings';
import { Card, makeStyles, Shine, Symbol, Text, useHaptics } from '@/ui';

const ICON = 18;

/** "2 nowe rekordy", with one flash of light and one vibration for all of them. */
export function SummaryRecords() {
  const styles = useStyles();
  const haptics = useHaptics();
  const { records } = useSummary();
  const { newRecords, record } = useHistoryTexts();
  const [hasEffect] = useSetting('motion.recordEffect');
  const count = records.length;
  useEffect(() => {
    if (count > 0) haptics.record();
  }, [count, haptics]);
  if (count === 0) return null;
  return (
    <SummarySection>
      <Card cornerRadius={radius.card} style={styles.card}>
        <View style={styles.title}>
          <Symbol name="trophy" size={ICON} color="record" />
          <Text variant="bodyRowStrong" accessibilityRole="header">
            {newRecords(count)}
          </Text>
        </View>
        {records.map(({ exerciseId, name, event }) => (
          <View
            key={exerciseId}
            accessible
            accessibilityLabel={`${name}, ${record(event)}`}
            style={styles.row}
          >
            <Text variant="subhead" color="textOnCardDim" style={styles.name}>
              {name}
            </Text>
            <Text variant="subheadStrong" color="record">
              {record(event)}
            </Text>
          </View>
        ))}
        {hasEffect ? <Shine cornerRadius={radius.card} /> : null}
      </Card>
    </SummarySection>
  );
}

const BADGE = 46;

/** The badges this workout brought. */
export function SummaryBadges() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { badges } = useSummary();
  const { badge, badgeMark } = useHistoryTexts();
  if (badges.length === 0) return null;
  return (
    <SummarySection>
      <View style={styles.badges}>
        {badges.map((one) => {
          const label = t(one.kind === 'start' ? 'badges.first' : 'badges.new');
          return (
            <Card key={`${one.kind} ${one.level}`} cornerRadius={radius.card} style={styles.badge}>
              <View style={styles.mark} accessibilityElementsHidden>
                <Text variant="subheadStrong" color="onAccent">
                  {badgeMark(one)}
                </Text>
              </View>
              <View accessible accessibilityLabel={`${label}, ${badge(one)}`} style={styles.name}>
                <Text variant="captionCaps" color="accent" isUppercase>
                  {label}
                </Text>
                <Text variant="bodyRowStrong">{badge(one)}</Text>
              </View>
            </Card>
          );
        })}
      </View>
    </SummarySection>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: { padding: spacing.x16, gap: spacing.x12, borderWidth: 1, borderColor: colors.record },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.x8 },
  name: { flex: 1 },
  badges: { gap: spacing.x8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x14,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x14,
  },
  mark: {
    width: BADGE,
    height: BADGE,
    borderRadius: 15,
    borderCurve: 'continuous',
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
