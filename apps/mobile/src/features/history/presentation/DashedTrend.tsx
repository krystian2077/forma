import { Circle, DashPathEffect, Line, Path, vec } from '@shopify/react-native-skia';

import { SkiaCanvas, useTheme } from '@/ui';

// Drawn in the mockup's own 150×90 coordinates (HistoriaPusta.html).
const TREND = 'M14 70 L44 60 L74 62 L104 40 L136 18';
const DASH = [6, 8];

/** Decoration for the empty history; the title next to it says the same in words. */
export function DashedTrend() {
  const { colors } = useTheme();
  return (
    <SkiaCanvas style={{ width: 150, height: 90 }} accessibilityElementsHidden>
      <Line
        p1={vec(8, 78)}
        p2={vec(142, 78)}
        color={colors.fill2}
        strokeWidth={2}
        strokeCap="round"
      />
      <Path
        path={TREND}
        style="stroke"
        strokeWidth={3.5}
        strokeCap="round"
        strokeJoin="round"
        color={colors.accent}
        opacity={0.8}
      >
        <DashPathEffect intervals={DASH} />
      </Path>
      <Circle cx={136} cy={18} r={6} color={colors.accent} />
    </SkiaCanvas>
  );
}
