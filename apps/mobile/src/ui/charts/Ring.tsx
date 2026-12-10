import { duration } from '@forma/design';
import { Path, Skia } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { Easing, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { useMotion } from '../motion/MotionProvider';
import { gentleSpring } from '../motion/presets';
import { useAnimatedColor } from '../motion/useAnimatedColor';
import { useTheme } from '../theme/ThemeProvider';

import { SkiaCanvas } from './SkiaCanvas';

interface RingProps {
  readonly diameter: number;
  readonly thickness: number;
  /** 0 to 1; values outside are clamped. */
  readonly progress: number;
  readonly accessibilityLabel: string;
  /** Milliseconds: from `progress` it empties at an even pace, without a step (docs/10 #4). */
  readonly runsOutIn?: number;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
const TOP = -90;
const FULL_TURN = 359.999;

export function Ring(props: RingProps) {
  const { diameter, thickness, progress, accessibilityLabel, runsOutIn } = props;
  const { colors } = useTheme();
  const accent = useAnimatedColor(colors.accent);
  const isReduced = useMotion() !== 'full';
  const end = useSharedValue(clamp(progress));
  useEffect(() => {
    const target = clamp(progress);
    if (runsOutIn !== undefined) {
      end.set(target);
      end.set(withTiming(0, { duration: runsOutIn, easing: Easing.linear }));
      return;
    }
    end.set(
      isReduced
        ? withTiming(target, { duration: duration.fast })
        : withSpring(target, gentleSpring),
    );
  }, [progress, runsOutIn, end, isReduced]);

  const path = useMemo(() => {
    const inset = thickness / 2;
    const side = diameter - thickness;
    const builder = Skia.PathBuilder.Make();
    builder.addArc(Skia.XYWHRect(inset, inset, side, side), TOP, FULL_TURN);
    return builder.build();
  }, [diameter, thickness]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamp(progress) * 100) }}
    >
      <SkiaCanvas style={{ width: diameter, height: diameter }}>
        <Path path={path} style="stroke" strokeWidth={thickness} color={colors.fill2} />
        <Path
          path={path}
          style="stroke"
          strokeWidth={thickness}
          strokeCap="round"
          start={0}
          end={end}
          color={accent}
        />
      </SkiaCanvas>
    </View>
  );
}
