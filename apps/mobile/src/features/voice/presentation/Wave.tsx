import { duration } from '@forma/design';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { makeStyles, useMotion } from '@/ui';

import { useVoiceEntry } from './VoiceContext';

/** The drawing of Glos: fifteen bars, highest in the middle. Heights at full voice, in points. */
const SHAPE = [10, 18, 28, 40, 30, 46, 34, 22, 38, 26, 16, 30, 20, 12, 8] as const;
const TALLEST = 46;
const BAR = 5;
const GAP = 4;
const HEIGHT = 50;
/** A bar never disappears: at silence it rests at this part of its height. */
const REST = 0.22;
const DIMMEST = 0.55;

interface BarProps {
  readonly height: number;
  readonly level: SharedValue<number>;
}

function Bar({ height, level }: BarProps) {
  const styles = useStyles();
  const look = useAnimatedStyle(() => ({
    height: height * (REST + (1 - REST) * level.value),
    opacity: DIMMEST + (1 - DIMMEST) * (height / TALLEST),
  }));
  return <Animated.View style={[styles.bar, look]} />;
}

interface WaveProps {
  /** Still once the sentence is over. */
  readonly isListening: boolean;
}

/** Moves with the loudness of the voice, on the UI thread: the screen is not drawn again. */
export function Wave({ isListening }: WaveProps) {
  const styles = useStyles();
  const voice = useVoiceEntry();
  const motion = useMotion();
  const level = useSharedValue(isListening ? 0 : 1);
  useEffect(() => {
    const settle = (value: number) => {
      level.value = motion === 'none' ? value : withTiming(value, { duration: duration.fast });
    };
    // Over, or no movement asked for: the bars stand as drawn.
    if (!isListening || motion === 'none') {
      settle(1);
      return undefined;
    }
    return voice.subscribeLevel(settle);
  }, [isListening, level, motion, voice]);
  return (
    <View
      style={styles.wave}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {SHAPE.map((height, index) => (
        <Bar key={index} height={height} level={level} />
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  wave: { height: HEIGHT, flexDirection: 'row', alignItems: 'center', gap: GAP },
  bar: { width: BAR, borderRadius: BAR / 2, backgroundColor: colors.accent },
}));
