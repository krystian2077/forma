import { layout, radius, spacing } from '@forma/design';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useToday } from '@/composition/useToday';
import type { LocalDate } from '@/core/domain/LocalDate';
import { formatDayMonth, formatMonth } from '@/platform/format/format';
import { Card, makeStyles, Symbol, Text, Touchable, useHaptics, useMotion } from '@/ui';

import type { PastWorkout } from '../application/ports';
import { isSameMonth, monthOf, shiftMonth, weeksOf, type Month } from '../domain/calendar';

const DAY = 30;
const ARROW = 14;
const SWIPE = 40;
const SWIPE_START = 15;
const WEEKDAYS = ['1', '2', '3', '4', '5', '6', '7'] as const;

interface DayProps {
  readonly date: LocalDate;
  readonly workouts: readonly PastWorkout[];
  readonly isToday: boolean;
  readonly onOpen: (workout: PastWorkout) => void;
}

function Day({ date, workouts, isToday, onOpen }: DayProps) {
  const styles = useStyles();
  const [workout] = workouts;
  const circle = [styles.circle, isToday && styles.today, workout && styles.done];
  const color = workout ? 'onAccent' : isToday ? 'text' : 'textTertiary';
  const number = (
    <View style={circle}>
      <Text variant="footnoteStrong" color={color} maxFontSizeMultiplier={1.2}>
        {String(date.day)}
      </Text>
    </View>
  );
  // A day without a workout says nothing a screen reader would need.
  if (!workout) return <View accessibilityElementsHidden>{number}</View>;
  const names = workouts.map(({ name }) => name).join(', ');
  return (
    <Touchable
      accessibilityLabel={`${formatDayMonth(date)}, ${names}`}
      hitSlop={(layout.minTouchTarget - DAY) / 2}
      onPress={() => onOpen(workout)}
    >
      {number}
    </Touchable>
  );
}

interface CalendarCardProps {
  readonly month: Month;
  readonly workouts: readonly PastWorkout[];
  readonly onMonth: (month: Month) => void;
  readonly onOpen: (workout: PastWorkout) => void;
}

export function CalendarCard({ month, workouts, onMonth, onOpen }: CalendarCardProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const today = useToday();
  const isFull = useMotion() === 'full';
  const isCurrent = isSameMonth(month, monthOf(today));
  const weeks = useMemo(() => weeksOf(month), [month]);

  const swipe = useMemo(() => {
    const go = (by: number) => {
      // There is nothing to see in the future.
      if (by > 0 && isCurrent) return;
      haptics.selection();
      onMonth(shiftMonth(month, by));
    };
    return Gesture.Pan()
      .runOnJS(true)
      .activeOffsetX([-SWIPE_START, SWIPE_START])
      .failOffsetY([-SWIPE_START, SWIPE_START])
      .onEnd(({ translationX }) => {
        if (Math.abs(translationX) >= SWIPE) go(translationX < 0 ? 1 : -1);
      });
  }, [month, isCurrent, haptics, onMonth]);

  const arrow = (by: number) => (
    <Touchable
      accessibilityLabel={t(by < 0 ? 'history.previousMonth' : 'history.nextMonth')}
      accessibilityState={{ disabled: by > 0 && isCurrent }}
      disabled={by > 0 && isCurrent}
      hitSlop={(layout.minTouchTarget - DAY) / 2}
      feedback="selection"
      onPress={() => onMonth(shiftMonth(month, by))}
      style={[styles.arrow, by > 0 && isCurrent && styles.arrowOff]}
    >
      <Symbol name={by < 0 ? 'chevron.left' : 'chevron.right'} size={ARROW} color="textOnCardDim" />
    </Touchable>
  );

  return (
    <GestureDetector gesture={swipe}>
      <View>
        <Card cornerRadius={radius.setGrid} style={styles.card}>
          <View style={styles.head}>
            <Text variant="bodyRowStrong" accessibilityRole="header">
              {formatMonth(month)}
            </Text>
            <View style={styles.arrows}>
              {arrow(-1)}
              {arrow(1)}
            </View>
          </View>
          <View style={styles.week} accessibilityElementsHidden>
            {WEEKDAYS.map((weekday) => (
              <View key={weekday} style={styles.cell}>
                <Text variant="micro" color="textTertiary" isUppercase maxFontSizeMultiplier={1.2}>
                  {t(`weekday.short.${weekday}`)}
                </Text>
              </View>
            ))}
          </View>
          <Animated.View
            key={`${month.year}-${month.month}`}
            {...(isFull ? { entering: FadeIn.duration(200) } : {})}
            style={styles.weeks}
          >
            {weeks.map((week, row) => (
              <View key={row} style={styles.week}>
                {week.map((date, column) => (
                  <View key={column} style={styles.cell}>
                    {date ? (
                      <Day
                        date={date}
                        workouts={workouts.filter((one) => one.date.equals(date))}
                        isToday={date.equals(today)}
                        onOpen={onOpen}
                      />
                    ) : null}
                  </View>
                ))}
              </View>
            ))}
          </Animated.View>
        </Card>
      </View>
    </GestureDetector>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: { padding: spacing.x16 },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.x8,
  },
  arrows: { flexDirection: 'row', gap: spacing.x6 },
  arrow: {
    width: DAY,
    height: DAY,
    borderRadius: DAY / 2,
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowOff: { opacity: 0.4 },
  weeks: { gap: spacing.x4, marginTop: spacing.x4 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', minHeight: 14, marginTop: 0 },
  circle: {
    width: DAY,
    height: DAY,
    borderRadius: DAY / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  today: { borderColor: colors.accent },
  done: { backgroundColor: colors.accent },
}));
