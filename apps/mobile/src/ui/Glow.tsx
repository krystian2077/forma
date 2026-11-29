import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radialGlow } from './theme/css';
import { useTheme } from './theme/ThemeProvider';

interface GlowProps {
  readonly opacity: number;
  readonly style?: StyleProp<ViewStyle>;
}

/** A blurred accent ellipse. A radial gradient costs the GPU far less than a real 60 pt blur. */
export function Glow({ opacity, style }: GlowProps) {
  const { colors } = useTheme();
  const look: ViewStyle = { opacity, backgroundImage: radialGlow(colors.accent) };
  return <View pointerEvents="none" accessibilityElementsHidden style={[look, style]} />;
}
