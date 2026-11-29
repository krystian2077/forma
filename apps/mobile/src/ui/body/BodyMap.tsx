import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../theme/ThemeProvider';
import { BODY_RATIO, bodyPaths, WHOLE_BODY, type BodySide, type Highlights } from './bodyGeometry';
import { HEAD } from './bodyShapes';

interface BodyFigureProps extends Highlights {
  readonly side: BodySide;
  readonly width: number;
  readonly height?: number;
  readonly viewBox?: string;
}

export function BodyFigure(props: BodyFigureProps) {
  const { side, width, main, helping, height = width * BODY_RATIO, viewBox = WHOLE_BODY } = props;
  const { colors } = useTheme();
  const paths = useMemo(() => bodyPaths(side, { main, helping }), [side, main, helping]);
  return (
    <Svg width={width} height={height} viewBox={viewBox}>
      <Path d={HEAD} fill={colors.fill1} />
      <Path d={paths.outline} fill={colors.fill1} />
      <Path d={paths.rest} fill={colors.fill3} />
      <Path d={paths.helping} fill={colors.accentSoft} />
      <Path d={paths.main} fill={colors.accent} />
    </Svg>
  );
}

interface BodyMapProps extends Highlights {
  /** Of one figure. */
  readonly width: number;
  /** For example "Plecy, pomocniczo biceps". Without it the map is only a decoration. */
  readonly accessibilityLabel?: string;
}

const GAP = 0.12;

/** Front and back with the trained muscles lit up (docs/03 §9). */
export function BodyMap({ width, main, helping, accessibilityLabel }: BodyMapProps) {
  const access = accessibilityLabel
    ? ({ accessible: true, accessibilityRole: 'image', accessibilityLabel } as const)
    : { accessibilityElementsHidden: true };
  return (
    <View {...access} style={{ flexDirection: 'row', gap: Math.round(width * GAP) }}>
      <BodyFigure side="front" width={width} main={main} helping={helping} />
      <BodyFigure side="back" width={width} main={main} helping={helping} />
    </View>
  );
}
