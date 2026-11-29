import { duration } from '@forma/design';
import { Path, Skia } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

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
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
const TOP = -90;
const FULL_TURN = 359.999;

export function Ring({ diameter, thickness, progress, accessibilityLabel }: RingProps) {
  const { colors } = useTheme();
  const accent = useAnimatedColor(colors.accent);
  const isReduced = useMotion() !== 'full';
  const end = useSharedValue(clamp(progress));
  useEffect(() => {
    const target = clamp(progress);
    end.set(
      isReduced
        ? withTiming(target, { duration: duration.fast })
        : withSpring(target, gentleSpring),
    );
  }, [progress, end, isReduced]);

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
