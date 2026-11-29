import { typography, type TextVariant } from '@forma/design';
import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useMotion } from './motion/MotionProvider';
import { useSpring } from './motion/useSpring';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

interface DigitProps {
  readonly digit: number;
  readonly height: number;
  readonly variant: TextVariant;
}

function Digit({ digit, height, variant }: DigitProps) {
  const styles = useStyles();
  const springTo = useSpring();
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(springTo(digit, 'snappy'));
  }, [digit, shown, springTo]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -shown.get() * height }] }));
  return (
    <View style={[styles.window, { height }]}>
      {/* Holds the width: every digit of the font is equally wide. */}
      <Text variant={variant} style={styles.hidden}>
        0
      </Text>
      <Animated.View style={[styles.column, style]}>
        {DIGITS.map((one) => (
          <Text key={one} variant={variant} style={{ height, lineHeight: height }}>
            {one}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

interface RollingNumberProps {
  readonly text: string;
  readonly variant: TextVariant;
}

/** docs/10 #7: digits roll into place. Anything else in the text stands still. */
export function RollingNumber({ text, variant }: RollingNumberProps) {
  const styles = useStyles();
  const motion = useMotion();
  const { fontScale } = useWindowDimensions();
  const font: { fontSize: number; maxFontSizeMultiplier?: number } = typography[variant];
  const scale = Math.min(fontScale, font.maxFontSizeMultiplier ?? fontScale);
  const height = Math.ceil(font.fontSize * LINE * scale);
  if (motion !== 'full') return <Text variant={variant}>{text}</Text>;
  return (
    <View style={styles.row} accessible accessibilityLabel={text}>
      {[...text].map((character, index) => {
        const digit = DIGITS.indexOf(character);
        // Counted from the end, so that the units stay the units when the number grows.
        const key = text.length - index;
        return digit < 0 ? (
          <Text key={key} variant={variant} style={{ lineHeight: height }}>
            {character}
          </Text>
        ) : (
          <Digit key={key} digit={digit} height={height} variant={variant} />
        );
      })}
    </View>
  );
}

const LINE = 1.25;

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row' },
  window: { overflow: 'hidden' },
  hidden: { opacity: 0 },
  column: { position: 'absolute', top: 0, left: 0 },
}));
