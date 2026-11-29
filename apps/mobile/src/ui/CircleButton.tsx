import { layout, size } from '@forma/design';

import { Glass } from './Glass';
import { Symbol, type SymbolName } from './Symbol';
import type { TextColor } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

interface CircleButtonProps {
  readonly symbol: SymbolName;
  readonly accessibilityLabel: string;
  readonly onPress?: () => void;
  readonly diameter?: number;
  readonly color?: TextColor;
  readonly iconSize?: number;
}

const ICON_SIZE = 18;

export function CircleButton(props: CircleButtonProps) {
  const { diameter = size.circleButton, color = 'textOnCardDim', iconSize = ICON_SIZE } = props;
  const styles = useStyles();
  const hitSlop = Math.max(0, (layout.minTouchTarget - diameter) / 2);
  return (
    <Touchable
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      hitSlop={hitSlop}
    >
      <Glass
        cornerRadius={diameter / 2}
        style={[styles.circle, { width: diameter, height: diameter }]}
      >
        <Symbol name={props.symbol} size={iconSize} color={color} />
      </Glass>
    </Touchable>
  );
}

interface BackButtonProps {
  /** Full spoken label, e.g. "Wstecz: Ustawienia". */
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
}

export const BackButton = ({ accessibilityLabel, onPress }: BackButtonProps) => (
  <CircleButton
    symbol="chevron.left"
    diameter={size.backButton}
    color="text"
    accessibilityLabel={accessibilityLabel}
    onPress={onPress}
  />
);

export function CloseButton({ accessibilityLabel, onPress }: BackButtonProps) {
  const styles = useStyles();
  return (
    <Touchable
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={(layout.minTouchTarget - size.closeButton) / 2}
      style={styles.close}
    >
      <Symbol name="xmark" size={12} color="textOnCardDim" weight="bold" />
    </Touchable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  circle: { alignItems: 'center', justifyContent: 'center' },
  close: {
    width: size.closeButton,
    height: size.closeButton,
    borderRadius: size.closeButton / 2,
    backgroundColor: colors.fill2,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
