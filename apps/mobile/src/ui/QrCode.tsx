import { codeColors, radius, size as sizes } from '@forma/design';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { qrShape } from './qrPath';
import { makeStyles } from './theme/makeStyles';

interface QrCodeProps {
  readonly value: string;
  /** Said instead of the picture. */
  readonly accessibilityLabel: string;
}

/** A white tile with the code: black on white in every theme, so that any camera reads it. */
export function QrCode({ value, accessibilityLabel }: QrCodeProps) {
  const styles = useStyles();
  const { size, path } = useMemo(() => qrShape(value), [value]);
  // Whole points per module, so that no seam shows between neighbouring rows.
  const side = Math.floor((sizes.qrCode - sizes.qrCodeMargin * 2) / size) * size;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={styles.tile}
    >
      <Svg width={side} height={side} viewBox={`0 0 ${size} ${size}`}>
        <Path d={path} fill={codeColors.ink} />
      </Svg>
    </View>
  );
}

/** The same tile, before there is anything to show in it. */
export function QrPlaceholder({ children }: { readonly children?: React.ReactNode }) {
  const styles = useStyles();
  return <View style={styles.tile}>{children}</View>;
}

const useStyles = makeStyles(() => ({
  tile: {
    width: sizes.qrCode,
    height: sizes.qrCode,
    borderRadius: radius.cardTile,
    borderCurve: 'continuous',
    backgroundColor: codeColors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
