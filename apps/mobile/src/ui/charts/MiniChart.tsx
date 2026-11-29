import { duration, easing } from '@forma/design';
import { Circle, Path, Skia } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { useMotion } from '../motion/MotionProvider';
import { useAnimatedColor } from '../motion/useAnimatedColor';
import { useTheme } from '../theme/ThemeProvider';

import { linePoints, type Point } from './chartGeometry';
import { SkiaCanvas } from './SkiaCanvas';

interface MiniChartProps {
  readonly values: readonly number[];
  readonly width: number;
  readonly height: number;
  /** A sentence for VoiceOver, e.g. "Hip thrust, wzrost o 10 kg w 8 tygodni". */
  readonly accessibilityLabel: string;
}

const LINE_WIDTH = 2.5;
const DOT_RADIUS = 3.5;

function buildPaths(points: readonly Point[], height: number) {
  const line = Skia.PathBuilder.Make();
  const area = Skia.PathBuilder.Make();
  const [first] = points;
  const last = points.at(-1);
  if (!first || !last) return { line: line.build(), area: area.build() };
  line.moveTo(first.x, first.y);
  area.moveTo(first.x, height);
  for (const { x, y } of points) {
    line.lineTo(x, y);
    area.lineTo(x, y);
  }
  area.lineTo(last.x, height);
  area.close();
  return { line: line.build(), area: area.build() };
}

export function MiniChart({ values, width, height, accessibilityLabel }: MiniChartProps) {
  const { colors } = useTheme();
  const accent = useAnimatedColor(colors.accent);
  const isReduced = useMotion() !== 'full';
  const drawn = useSharedValue(isReduced ? 1 : 0);
  useEffect(() => {
    if (isReduced) return;
    const curve = Easing.bezier(...easing.standard);
    drawn.set(withTiming(1, { duration: duration.chartDraw, easing: curve }));
  }, [drawn, isReduced]);

  const points = useMemo(
    () => linePoints(values, { width, height, padding: DOT_RADIUS }),
    [values, width, height],
  );
  const { line, area } = useMemo(() => buildPaths(points, height), [points, height]);
  const last = points.at(-1);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <SkiaCanvas style={{ width, height }}>
        <Path path={area} color={colors.accentChartFill} opacity={drawn} />
        <Path
          path={line}
          style="stroke"
          strokeWidth={LINE_WIDTH}
          strokeCap="round"
          strokeJoin="round"
          start={0}
          end={drawn}
          color={accent}
        />
        {last ? (
          <Circle cx={last.x} cy={last.y} r={DOT_RADIUS} color={accent} opacity={drawn} />
        ) : null}
      </SkiaCanvas>
    </View>
  );
}
