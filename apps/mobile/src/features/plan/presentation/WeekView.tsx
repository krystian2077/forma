import { radius, spacing } from '@forma/design';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type AccessibilityActionEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInUp, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { AccentSurface, Card, makeStyles, Text, useHaptics, useMotion, useSpring } from '@/ui';

import { minutesOf, type PlanDay } from '../domain/planDay';
import { placesInWeek, type Place } from '../domain/week';
import { usePlanStore } from './PlanContext';
import { usePlanTexts } from './usePlanTexts';

const WEEK: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];
const POINTS_PER_MINUTE = 4;
const TALLEST = 240;
const SHORTEST = 56;
const HELD_SCALE = 1.04;

interface BlockProps {
  readonly place: Place;
  readonly height: number;
  /** From the middle of one day to the next one. */
  readonly step: number;
  readonly index: number;
}

function Block({ place: { day, weekday }, height, step, index }: BlockProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const springTo = useSpring();
  const isFull = useMotion() === 'full';
  const store = usePlanStore();
  const { minutes, weekdayLong } = usePlanTexts();
  const distance = useSharedValue(0);
  const isHeld = useSharedValue(0);
  const move = useCallback(
    (by: number) => {
      const to = WEEK.find((one) => one === weekday + by);
      haptics.selection();
      if (to) store.move({ id: day.id, from: weekday }, to);
    },
    [day.id, weekday, store, haptics],
  );
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activateAfterLongPress(180)
        .onStart(() => {
          'worklet';
          isHeld.set(1);
          scheduleOnRN(haptics.press);
        })
        .onUpdate(({ translationX }) => {
          'worklet';
          distance.set(translationX);
        })
        .onEnd(() => {
          'worklet';
          const by = step > 0 ? Math.round(distance.get() / step) : 0;
          const to = Math.max(1, Math.min(7, weekday + by)) - weekday;
          if (to !== 0) scheduleOnRN(move, to);
        })
        .onFinalize(() => {
          'worklet';
          isHeld.set(0);
          distance.set(springTo(0, 'snappy'));
        }),
    [distance, isHeld, step, weekday, move, haptics, springTo],
  );
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: distance.get() }, { scale: 1 + isHeld.get() * (HELD_SCALE - 1) }],
    zIndex: isHeld.get(),
  }));
  const act = ({ nativeEvent }: AccessibilityActionEvent) =>
    move(nativeEvent.actionName === 'earlier' ? -1 : 1);
  const length = minutesOf(day.items);
  return (
    // Its own view: an animation of entering would overwrite the transform of the dragging.
    <Animated.View {...(isFull ? { entering: FadeInUp.delay(index * 30) } : {})}>
      <GestureDetector gesture={pan}>
        <Animated.View
          accessible
          accessibilityLabel={`${weekdayLong(weekday)}, ${day.name}, ${minutes(length)}`}
          accessibilityActions={[
            ...(weekday > 1 ? [{ name: 'earlier', label: t('plan.earlier') }] : []),
            ...(weekday < 7 ? [{ name: 'later', label: t('plan.later') }] : []),
          ]}
          onAccessibilityAction={act}
          style={style}
        >
          <AccentSurface cornerRadius={radius.chip} style={[styles.block, { minHeight: height }]}>
            <Text variant="micro" color="onAccent" numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {day.name}
            </Text>
            <Text variant="micro" color="onAccent" maxFontSizeMultiplier={1.1}>
              {t('plan.shortMinutes', { count: length })}
            </Text>
          </AccentSurface>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

/** PlanTydzien: how long every training takes, and on which day. */
export function WeekView({ days }: { readonly days: readonly PlanDay[] }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { weekdayShort } = usePlanTexts();
  const [step, setStep] = useState(0);
  const places = placesInWeek(days);
  const longest = Math.max(1, ...places.map(({ day }) => minutesOf(day.items)));
  // Four points a minute, less when the longest one would not fit the screen.
  const scale = Math.min(POINTS_PER_MINUTE, TALLEST / longest);
  const heightOf = ({ items }: PlanDay) => Math.max(SHORTEST, minutesOf(items) * scale);
  return (
    <View style={styles.view}>
      <Card cornerRadius={radius.setGrid} style={styles.card}>
        <View
          style={styles.week}
          onLayout={({ nativeEvent }) => setStep(nativeEvent.layout.width / WEEK.length)}
        >
          {WEEK.map((weekday) => {
            const here = places.filter((place) => place.weekday === weekday);
            return (
              <View key={weekday} style={styles.column}>
                <Text
                  variant="captionStrong"
                  align="center"
                  color={here.length > 0 ? 'text' : 'textSecondary'}
                  maxFontSizeMultiplier={1.1}
                  accessibilityElementsHidden
                >
                  {weekdayShort(weekday)}
                </Text>
                {here.map((place, index) => (
                  <Block
                    key={place.day.id}
                    place={place}
                    height={heightOf(place.day)}
                    step={step}
                    index={weekday + index}
                  />
                ))}
                {here.length === 0 ? (
                  <View style={styles.free}>
                    <Text variant="micro" color="textTertiary" maxFontSizeMultiplier={1}>
                      {t('plan.free')}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </Card>
      <Text variant="footnote" color="textSecondary" style={styles.hint}>
        {t('plan.weekHint')}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  view: { gap: spacing.x10 },
  card: { padding: spacing.x8, paddingVertical: spacing.x14 },
  week: { flexDirection: 'row' },
  column: { flex: 1, paddingHorizontal: 2.5, gap: spacing.x8 },
  block: {
    justifyContent: 'space-between',
    paddingHorizontal: spacing.x4,
    paddingVertical: spacing.x8,
    overflow: 'hidden',
  },
  free: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.chip,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.fill3,
  },
  hint: { marginHorizontal: spacing.x4 },
}));
