import { duration, easing, spacing } from '@forma/design';
import { Circle, Line, Path, Skia, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { useMotion } from '../motion/MotionProvider';
import { useAnimatedColor } from '../motion/useAnimatedColor';
import { Text } from '../Text';
import { makeStyles } from '../theme/makeStyles';
import { useTheme } from '../theme/ThemeProvider';

import { linePoints, type Point } from './chartGeometry';
import { SkiaCanvas } from './SkiaCanvas';

const HEIGHT = 110;
const LINE_WIDTH = 2.5;
const DOT_RADIUS = 5;
const GRID = [0.1, 0.5, 0.9];

interface LineChartProps {
  readonly values: readonly number[];
  /** Under the line, from left to right. */
  readonly labels: readonly string[];
  /** A sentence for VoiceOver. */
  readonly accessibilityLabel: string;
  /** The last point is a record. */
  readonly isRecord?: boolean;
}

function buildPaths(points: readonly Point[]) {
  const line = Skia.PathBuilder.Make();
  const area = Skia.PathBuilder.Make();
  const [first] = points;
  const last = points.at(-1);
  if (first && last) {
    line.moveTo(first.x, first.y);
    area.moveTo(first.x, HEIGHT);
    for (const { x, y } of points) {
      line.lineTo(x, y);
      area.lineTo(x, y);
    }
    area.lineTo(last.x, HEIGHT);
    area.close();
  }
  return { line: line.build(), area: area.build() };
}

/** The progress of one exercise. The line is drawn once; new numbers only move it. */
export function LineChart({ values, labels, accessibilityLabel, isRecord }: LineChartProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const accent = useAnimatedColor(colors.accent);
  const isReduced = useMotion() !== 'full';
  const [width, setWidth] = useState(0);
  const drawn = useSharedValue(isReduced ? 1 : 0);
  useEffect(() => {
    if (isReduced || width === 0) return;
    const curve = Easing.bezier(...easing.standard);
    drawn.set(withTiming(1, { duration: duration.chartDraw, easing: curve }));
  }, [drawn, isReduced, width]);

  const points = useMemo(
    () => linePoints(values, { width, height: HEIGHT, padding: DOT_RADIUS + 1 }),
    [values, width],
  );
  const { line, area } = useMemo(() => buildPaths(points), [points]);
  const last = points.at(-1);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <View
        style={styles.canvas}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      >
        {width > 0 ? (
          <SkiaCanvas style={{ width, height: HEIGHT }}>
            {GRID.map((share) => (
              <Line
                key={share}
                p1={vec(0, share * HEIGHT)}
                p2={vec(width, share * HEIGHT)}
                color={colors.separator}
                strokeWidth={1}
              />
            ))}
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
              <Circle
                cx={last.x}
                cy={last.y}
                r={DOT_RADIUS}
                color={isRecord ? colors.record : accent}
                opacity={drawn}
              />
            ) : null}
          </SkiaCanvas>
        ) : null}
      </View>
      <View style={styles.labels} accessibilityElementsHidden>
        {labels.map((label, index) => (
          <Text key={index} variant="micro" color="textTertiary">
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  canvas: { height: HEIGHT },
  labels: { marginTop: spacing.x8, flexDirection: 'row', justifyContent: 'space-between' },
}));
