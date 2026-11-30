import { radius, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useToday } from '@/composition/useToday';
import { useSetting } from '@/features/settings';
import {
  AccentSurface,
  Card,
  makeStyles,
  Text,
  Touchable,
  useHaptics,
  useLargeText,
  useMotion,
} from '@/ui';

import type { Overview } from '../domain/overview';
import { shiftText } from '../domain/shift';
import { useWorkoutTexts } from './useWorkoutTexts';

/** MainPrzesun: at most one question, which any answer takes away until the next time. */
export function MissedDay({ missed, dropped }: Pick<Overview, 'missed' | 'dropped'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const today = useToday();
  const isLarge = useLargeText();
  const isFull = useMotion() === 'full';
  const { weekdayOn } = useWorkoutTexts();
  const [, answer] = useSetting('hints.shift');
  if (!missed) {
    if (dropped.length === 0) return null;
    const names = dropped.map(({ name }) => name).join(', ');
    return (
      <Text variant="footnote" color="textSecondary">
        {t('hints.dropped', { names })}
      </Text>
    );
  }
  const { weekday, day, by } = missed;
  const reply = (days: number) => {
    haptics.selection();
    answer(shiftText(today, { from: weekday, by: days }));
  };
  return (
    <Animated.View {...(isFull ? { entering: FadeIn, exiting: FadeOut } : {})}>
      <Card cornerRadius={radius.cardSmall} style={[styles.card, isLarge && styles.tall]}>
        <Text variant="callout" color="textBody2" style={styles.text}>
          {t('hints.missed', { when: weekdayOn(weekday), name: day.name })}
        </Text>
        <View style={styles.buttons}>
          <Touchable accessibilityLabel={t('hints.shift')} hitSlop={6} onPress={() => reply(by)}>
            <AccentSurface cornerRadius={16} sheen="none" style={styles.shift}>
              <Text variant="calloutStrong" color="onAccent">
                {t('hints.shift')}
              </Text>
            </AccentSurface>
          </Touchable>
          <Touchable accessibilityLabel={t('hints.leave')} hitSlop={10} onPress={() => reply(0)}>
            <Text variant="calloutStrong" color="textSecondary">
              {t('hints.leave')}
            </Text>
          </Touchable>
        </View>
      </Card>
    </Animated.View>
  );
}

const useStyles = makeStyles(() => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x10,
    paddingHorizontal: spacing.x14,
    paddingVertical: spacing.x12,
  },
  tall: { flexWrap: 'wrap' },
  text: { flex: 1, minWidth: 140 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10 },
  shift: { minHeight: 32, justifyContent: 'center', paddingHorizontal: spacing.x12 },
}));
