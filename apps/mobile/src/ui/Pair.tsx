import { spacing } from '@forma/design';
import { Children, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from './theme/makeStyles';
import { useLargeText } from './useLargeText';

interface PairProps {
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}

/** Equal parts side by side, and one under another when the text is large. */
export function Pair({ children, style }: PairProps) {
  const styles = useStyles();
  const isLarge = useLargeText();
  return (
    <View style={[styles.pair, isLarge && styles.stacked, style]}>
      {Children.toArray(children).map((child, index) => (
        <View key={index} style={isLarge ? undefined : styles.part}>
          {child}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  pair: { flexDirection: 'row', gap: spacing.x10 },
  stacked: { flexDirection: 'column' },
  part: { flex: 1 },
}));
