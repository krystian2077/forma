import { duration, easing, spacing } from '@forma/design';
import { Circle, Line, Path, Skia, vec, type SkPath } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { useMotion } from '../motion/MotionProvider';
import { useAnimatedColor } from '../motion/useAnimatedColor';
import { Text } from '../Text';
import { makeStyles } from '../theme/makeStyles';
import { useTheme } from '../theme/ThemeProvider';

import { linePoints, nearestIndex, type Point } from './chartGeometry';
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
  /** A calmer line drawn under the main one, as many points, e.g. the average of the weight. */
  readonly trend?: readonly number[];
  /** What one point says, for a finger on the chart and for VoiceOver; without it, nothing to read. */
  readonly describe?: (index: number) => string;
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

function useDrawn(width: number) {
  const isReduced = useMotion() !== 'full';
  const drawn = useSharedValue(isReduced ? 1 : 0);
  useEffect(() => {
    if (isReduced || width === 0) return;
    const curve = Easing.bezier(...easing.standard);
    drawn.set(withTiming(1, { duration: duration.chartDraw, easing: curve }));
  }, [drawn, isReduced, width]);
  return drawn;
}

function useGeometry(
  values: readonly number[],
  trend: readonly number[] | undefined,
  width: number,
) {
  return useMemo(() => {
    const box = { width, height: HEIGHT, padding: DOT_RADIUS + 1 };
    const scale = [...values, ...(trend ?? [])];
    const points = linePoints(values, box, scale);
    const hasTrend = trend !== undefined && trend.length === values.length;
    const calm = hasTrend ? buildPaths(linePoints(trend, box, scale)).line : null;
    return { box, points, calm, ...buildPaths(points) };
  }, [values, trend, width]);
}

type Box = ReturnType<typeof useGeometry>['box'];
type Touch = { readonly nativeEvent: { readonly locationX: number } };

/** A finger on the chart, or VoiceOver, reads one point; letting go returns to the last. */
function useReading(count: number, box: Box, describe: LineChartProps['describe']) {
  const [chosen, setChosen] = useState<number | null>(null);
  if (!describe) return { chosen: null, reading: null, outer: {}, touch: {} };
  const choose = ({ nativeEvent }: Touch) =>
    setChosen(nearestIndex(nativeEvent.locationX, count, box));
  const step = (by: number) =>
    setChosen(Math.min(count - 1, Math.max(0, (chosen ?? count - 1) + by)));
  const reading = describe(chosen ?? count - 1);
  return {
    chosen,
    reading,
    outer: {
      accessibilityValue: { text: reading },
      accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
      onAccessibilityAction: ({ nativeEvent }: { nativeEvent: { actionName: string } }) =>
        step(nativeEvent.actionName === 'increment' ? 1 : -1),
    },
    touch: {
      onStartShouldSetResponder: () => true,
      onMoveShouldSetResponder: () => true,
      onResponderGrant: choose,
      onResponderMove: choose,
      onResponderRelease: () => setChosen(null),
      onResponderTerminate: () => setChosen(null),
    },
  };
}

interface DrawingProps {
  readonly width: number;
  readonly paths: { readonly area: SkPath; readonly calm: SkPath | null; readonly line: SkPath };
  readonly dot: Point | undefined;
  readonly dotColor: string | SharedValue<string>;
  readonly drawn: SharedValue<number>;
}

function Drawing({ width, paths: { area, calm, line }, dot, dotColor, drawn }: DrawingProps) {
  const { colors } = useTheme();
  const accent = useAnimatedColor(colors.accent);
  return (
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
      {calm ? (
        <Path
          path={calm}
          style="stroke"
          strokeWidth={LINE_WIDTH}
          strokeCap="round"
          color={colors.textTertiary}
          opacity={drawn}
        />
      ) : null}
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
      {dot ? (
        <Circle cx={dot.x} cy={dot.y} r={DOT_RADIUS} color={dotColor} opacity={drawn} />
      ) : null}
    </SkiaCanvas>
  );
}

/** The progress of one exercise. The line is drawn once; new numbers only move it. */
export function LineChart(props: LineChartProps) {
  const { values, labels, accessibilityLabel, isRecord, trend, describe } = props;
  const styles = useStyles();
  const { colors } = useTheme();
  const accent = useAnimatedColor(colors.accent);
  const [width, setWidth] = useState(0);
  const drawn = useDrawn(width);
  const { box, points, calm, line, area } = useGeometry(values, trend, width);
  const { chosen, reading, outer, touch } = useReading(values.length, box, describe);
  const last = points.at(-1);
  const dot = (chosen === null ? undefined : points[chosen]) ?? last;
  return (
    <View
      accessible
      accessibilityRole={describe ? 'adjustable' : 'image'}
      accessibilityLabel={accessibilityLabel}
      {...outer}
    >
      {reading === null ? null : (
        <Text
          variant="footnoteStrong"
          color={chosen === null ? 'textTertiary' : 'text'}
          style={styles.reading}
        >
          {reading}
        </Text>
      )}
      <View
        style={styles.canvas}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        {...touch}
      >
        {width > 0 ? (
          <Drawing
            width={width}
            paths={{ area, calm, line }}
            dot={dot}
            dotColor={isRecord && dot === last ? colors.record : accent}
            drawn={drawn}
          />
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
  reading: { marginBottom: spacing.x6 },
  labels: { marginTop: spacing.x8, flexDirection: 'row', justifyContent: 'space-between' },
}));
