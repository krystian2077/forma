import { radius, spacing } from '@forma/design';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { Card, makeStyles, SectionHeader, Text, useSpring } from '@/ui';

import type { Overview, WeekTile } from '../domain/overview';
import { MissedDay } from './MissedDay';
import { useWorkoutTexts } from './useWorkoutTexts';

const DOT = 8;

/** Fills when one is back to see it, not under the screen that covers it (docs/10 #13). */
function Dot({ isLit, isSeen }: { readonly isLit: boolean; readonly isSeen: boolean }) {
  const styles = useStyles();
  const springTo = useSpring();
  const fill = useSharedValue(isLit ? 1 : 0);
  useEffect(() => {
    if (isSeen) fill.set(springTo(isLit ? 1 : 0, 'gentle'));
  }, [isLit, isSeen, fill, springTo]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: fill.get() }] }));
  return (
    <View style={styles.dot}>
      <Animated.View style={[styles.dot, styles.lit, style]} />
    </View>
  );
}

function Tile({ tile, isSeen }: { readonly tile: WeekTile; readonly isSeen: boolean }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { weekdayShort, weekdayLong } = useWorkoutTexts();
  const isToday = tile.state === 'today';
  const isLit = tile.state !== 'open';
  return (
    <Card
      cornerRadius={radius.chip}
      style={[styles.tile, isToday ? styles.tileToday : styles.tileOther]}
    >
      <View
        accessible
        accessibilityLabel={`${weekdayLong(tile.weekday)}, ${t(`workout.state.${tile.state}`)}`}
        style={styles.tileContent}
      >
        <Text variant="footnoteStrong" color={isLit ? 'text' : 'textSecondary'}>
          {weekdayShort(tile.weekday)}
        </Text>
        <Dot isLit={isLit} isSeen={isSeen} />
      </View>
    </Card>
  );
}

type ThisWeekProps = Pick<Overview, 'week' | 'doneCount' | 'missed' | 'dropped'>;

export function ThisWeek({ week, doneCount, missed, dropped }: ThisWeekProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [isSeen, setIsSeen] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setIsSeen(true);
      return () => setIsSeen(false);
    }, []),
  );
  return (
    <View style={styles.section}>
      <SectionHeader
        title={t('workout.thisWeek')}
        detail={t('workout.doneOf', { done: doneCount, all: week.length })}
      />
      <View style={styles.week}>
        {week.map((tile) => (
          <Tile key={`${tile.weekday} ${tile.day.id}`} tile={tile} isSeen={isSeen} />
        ))}
      </View>
      <MissedDay missed={missed} dropped={dropped} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  section: { marginTop: spacing.x14, gap: spacing.x12 },
  week: { flexDirection: 'row', gap: spacing.x8 },
  tile: { flex: 1, borderWidth: 1.5 },
  tileToday: { borderColor: colors.accent },
  tileOther: { borderColor: 'transparent' },
  tileContent: { alignItems: 'center', gap: spacing.x8, paddingVertical: spacing.x12 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.fill2 },
  lit: { backgroundColor: colors.accent },
}));
