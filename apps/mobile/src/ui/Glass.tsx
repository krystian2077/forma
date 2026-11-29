import { effects } from '@forma/design';
import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from './theme/makeStyles';
import { topHighlight } from './theme/css';
import { useTheme } from './theme/ThemeProvider';

interface GlassProps {
  readonly cornerRadius: number;
  readonly children?: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}

export function Glass({ cornerRadius, children, style }: GlassProps) {
  const { scheme } = useTheme();
  const styles = useStyles();
  const shape: ViewStyle = { borderRadius: cornerRadius, borderCurve: 'continuous' };
  return (
    <View style={[shape, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, styles.clip]}>
        <BlurView tint={scheme} intensity={effects.blur.glass} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, shape, styles.tint]} />
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  clip: { overflow: 'hidden' },
  // The edge belongs to the top layer: on the container the blur would paint over it.
  tint: {
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
    boxShadow: topHighlight(colors.glassHighlight),
  },
}));
