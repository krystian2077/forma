import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useMotion } from './motion/MotionProvider';
import { makeStyles } from './theme/makeStyles';

const BAND = 60;
const SWEEP_MS = 900;
const GLOW_IN_MS = 300;
const GLOW_OUT_MS = 1500;
const GLOW_OPACITY = 0.18;
/** After the card has settled in. */
const DELAY_MS = 350;

interface ShineProps {
  readonly cornerRadius: number;
}

/** docs/10 #5: a band of light passes over a new record once, and its glow fades away. */
export function Shine({ cornerRadius }: ShineProps) {
  const styles = useStyles();
  const motion = useMotion();
  const [width, setWidth] = useState(0);
  const sweep = useSharedValue(0);
  const glow = useSharedValue(0);
  useEffect(() => {
    if (width === 0) return;
    const ease = { duration: SWEEP_MS, easing: Easing.inOut(Easing.ease) };
    sweep.set(withDelay(DELAY_MS, withTiming(1, ease)));
    glow.set(
      withDelay(
        DELAY_MS,
        withSequence(
          withTiming(GLOW_OPACITY, { duration: GLOW_IN_MS }),
          withTiming(0, { duration: GLOW_OUT_MS }),
        ),
      ),
    );
  }, [width, sweep, glow]);
  const band = useAnimatedStyle(() => ({
    transform: [{ translateX: -2 * BAND + sweep.get() * (width + 4 * BAND) }, { skewX: '-20deg' }],
  }));
  const light = useAnimatedStyle(() => ({ opacity: glow.get() }));
  if (motion !== 'full') return null;
  return (
    <View
      testID="shine"
      pointerEvents="none"
      accessibilityElementsHidden
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: cornerRadius }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.glow, light]} />
      <Animated.View style={[styles.band, band]} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  clip: { overflow: 'hidden', borderCurve: 'continuous' },
  glow: { backgroundColor: colors.accent },
  band: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: BAND,
    backgroundColor: colors.white,
    opacity: 0.12,
  },
}));
