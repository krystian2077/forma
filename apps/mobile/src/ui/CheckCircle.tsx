import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { duration, spring } from '@forma/design';

import { useMotion } from './motion/MotionProvider';
import { makeStyles } from './theme/makeStyles';
import { useTheme } from './theme/ThemeProvider';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SIZE = 34;
const LENGTH = 24;
const DRAW_MS = 350;
const WAVE_MS = 600;
const SMALL = 0.86;
const BIG = 1.12;
const WAVE_SCALE = 2.2;
const WAVE_OPACITY = 0.5;

/** docs/10 #2: fills, draws the mark and sends a wave, once, at the moment it becomes checked. */
export function CheckCircle({ isChecked }: { readonly isChecked: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const motion = useMotion();
  const wasChecked = useRef(isChecked);
  const fill = useSharedValue(isChecked ? 1 : 0);
  const scale = useSharedValue(1);
  const drawn = useSharedValue(isChecked ? 1 : 0);
  const wave = useSharedValue(1);

  useEffect(() => {
    if (wasChecked.current === isChecked) return;
    wasChecked.current = isChecked;
    const target = isChecked ? 1 : 0;
    if (motion !== 'full' || !isChecked) {
      const time = motion === 'none' ? 0 : duration.crossfade;
      fill.set(withTiming(target, { duration: time }));
      drawn.set(withTiming(target, { duration: time }));
      return;
    }
    fill.set(1);
    scale.set(
      withSequence(
        withTiming(SMALL, { duration: 0 }),
        withSpring(BIG, spring.snappy),
        withSpring(1, spring.snappy),
      ),
    );
    drawn.set(withTiming(1, { duration: DRAW_MS }));
    wave.set(0);
    wave.set(withTiming(1, { duration: WAVE_MS }));
  }, [isChecked, motion, fill, scale, drawn, wave]);

  const fillStyle = useAnimatedStyle(() => ({
    opacity: fill.get(),
    transform: [{ scale: scale.get() }],
  }));
  const waveStyle = useAnimatedStyle(() => ({
    opacity: WAVE_OPACITY * (1 - wave.get()),
    transform: [{ scale: 1 + (WAVE_SCALE - 1) * wave.get() }],
  }));
  const mark = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - drawn.get()) }));

  return (
    <View style={styles.box} accessibilityElementsHidden>
      <View style={styles.ring} />
      <Animated.View pointerEvents="none" style={[styles.layer, styles.accent, waveStyle]} />
      <Animated.View style={[styles.layer, styles.accent, fillStyle]}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 34 34">
          <AnimatedPath
            animatedProps={mark}
            d="M10.5 17.5 L15 22 L23.5 12.5"
            stroke={colors.onAccent}
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={LENGTH}
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  box: { width: SIZE, height: SIZE },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    borderColor: colors.fill2,
  },
  layer: { position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
  accent: { backgroundColor: colors.accent },
}));
