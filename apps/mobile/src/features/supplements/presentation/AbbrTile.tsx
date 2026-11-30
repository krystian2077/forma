import { ACCENT_NAMES, accentColors, withAlpha, type AccentName } from '@forma/design';
import { View } from 'react-native';

import { makeStyles, Text, useTheme } from '@/ui';

const ALPHA = 0.18;

export const colorOf = (name: string): AccentName =>
  ACCENT_NAMES.find((one) => one === name) ?? 'blue';

interface AbbrTileProps {
  readonly abbr: string;
  readonly color: string;
  readonly size?: number;
}

/** "Cr" in a square of its color. */
export function AbbrTile({ abbr, color, size = 42 }: AbbrTileProps) {
  const styles = useStyles();
  const { scheme } = useTheme();
  const { accent } = accentColors(colorOf(color), scheme);
  return (
    <View
      accessibilityElementsHidden
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size / 3.4,
          backgroundColor: withAlpha(accent, ALPHA),
        },
      ]}
    >
      <Text
        variant="subheadStrong"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.1}
        tint={accent}
      >
        {abbr}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  tile: { alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous', padding: 3 },
}));
