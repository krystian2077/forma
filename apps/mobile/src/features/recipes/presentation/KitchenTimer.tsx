import { spacing } from '@forma/design';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useContainer } from '@/composition/ContainerProvider';
import { formatClockShort } from '@/platform/format/format';
import { makeStyles, Ring, Text, TextButton, useHaptics, useLargeText } from '@/ui';

const SECOND = 1000;
const RING = 168;
const RING_WIDTH = 10;

interface KitchenTimerProps {
  readonly seconds: number;
  /** "7:00", what the recipe asks for. */
  readonly note: string;
}

/** Counts to a moment, not down by one: a phone that slept for a while still tells the truth. */
export function KitchenTimer({ seconds, note }: KitchenTimerProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const isLarge = useLargeText();
  const { clock } = useContainer();
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (end === null) return undefined;
    const tick = () => {
      const rest = Math.max(0, Math.ceil((end - clock.now().getTime()) / SECOND));
      setLeft(rest);
      if (rest > 0) return;
      setEnd(null);
      haptics.timerEnd();
    };
    const timer = setInterval(tick, SECOND / 4);
    return () => clearInterval(timer);
  }, [end, clock, haptics]);
  const toggle = () => {
    if (end !== null) return setEnd(null);
    const from = left > 0 ? left : seconds;
    setLeft(from);
    return setEnd(clock.now().getTime() + from * SECOND);
  };
  const label = end === null ? (left === 0 ? 'again' : 'start') : 'stop';
  return (
    <View style={styles.timer}>
      <View>
        <Ring
          diameter={RING}
          thickness={RING_WIDTH}
          progress={left / seconds}
          accessibilityLabel={t('recipes.timer', { time: formatClockShort(left) })}
        />
        <View style={styles.inside} accessibilityElementsHidden>
          <Text variant="largeTitle" maxFontSizeMultiplier={1.1}>
            {formatClockShort(left)}
          </Text>
          {isLarge ? null : (
            <Text variant="caption" color="textTertiary" maxFontSizeMultiplier={1.1}>
              {t('recipes.fromRecipe', { time: note })}
            </Text>
          )}
        </View>
      </View>
      <TextButton label={t(`recipes.timerAction.${label}`)} onPress={toggle} />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  timer: { marginTop: spacing.x28, alignItems: 'center', gap: spacing.x8 },
  inside: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
