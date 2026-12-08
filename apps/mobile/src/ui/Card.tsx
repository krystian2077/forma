import { effects, radius } from '@forma/design';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from './theme/makeStyles';
import { cornerWash, topHighlight, verticalGradient } from './theme/css';

interface CardProps {
  readonly children?: ReactNode;
  readonly cornerRadius?: number;
  readonly isSelected?: boolean;
  /** Washed with the accent from the corner: a card that stands for something of the app. */
  readonly isWashed?: boolean;
  readonly style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  cornerRadius = radius.card,
  isSelected = false,
  isWashed = false,
  style,
}: CardProps) {
  const styles = useStyles();
  return (
    <View
      style={[
        styles.card,
        { borderRadius: cornerRadius },
        isSelected && styles.selected,
        isWashed && styles.washed,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    backgroundImage: verticalGradient(colors.card),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.cardBorder,
    borderCurve: 'continuous',
    boxShadow: topHighlight(colors.cardHighlight),
  },
  washed: { backgroundImage: cornerWash(colors.accentWash, colors.card[1]) },
  selected: {
    boxShadow: `${topHighlight(colors.cardHighlight)}, 0px 0px 0px ${effects.selectedRing}px ${colors.accent}`,
  },
}));
