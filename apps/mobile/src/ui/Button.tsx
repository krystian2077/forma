import { effects, radius, size, spacing } from '@forma/design';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { AccentSurface } from './AccentSurface';
import { Glass } from './Glass';
import { Symbol, type SymbolName } from './Symbol';
import { Text, type TextColor } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';
import { useLargeText } from './useLargeText';

interface ButtonProps {
  readonly label: string;
  readonly onPress?: () => void;
  readonly symbol?: SymbolName;
  readonly isDisabled?: boolean;
  readonly style?: StyleProp<ViewStyle>;
}

interface PrimaryButtonProps extends ButtonProps {
  readonly height?: number;
  /** The caller vibrates itself, depending on what happened. */
  readonly isQuiet?: boolean;
}

interface ContentProps {
  readonly label: string;
  readonly symbol: SymbolName | undefined;
  readonly color: TextColor;
  readonly variant: 'body' | 'bodyRowStrong' | 'subheadStrong';
}

const ICON_SIZE = 15;
/** A label of the largest text still has to fit its button. */
const SMALLEST_LABEL = 0.6;
const FITTING = { flexShrink: 1 } as const;
const GLASS_HEIGHT = 40;

function ButtonContent({ label, symbol, color, variant }: ContentProps) {
  const styles = useStyles();
  // Large text breaks into a second line before it shrinks (Apple HIG, Dynamic Type).
  const lines = useLargeText() ? 2 : 1;
  return (
    <View style={styles.content}>
      {symbol ? <Symbol name={symbol} size={ICON_SIZE} color={color} /> : null}
      <Text
        variant={variant}
        color={color}
        align="center"
        numberOfLines={lines}
        adjustsFontSizeToFit
        minimumFontScale={SMALLEST_LABEL}
        style={FITTING}
      >
        {label}
      </Text>
    </View>
  );
}

const accessibility = (label: string, isDisabled: boolean) => ({
  accessibilityLabel: label,
  accessibilityState: { disabled: isDisabled },
  disabled: isDisabled,
});

export function PrimaryButton(props: PrimaryButtonProps) {
  const { label, onPress, symbol, isDisabled = false, isQuiet = false, style } = props;
  const { height = size.primaryButton } = props;
  const styles = useStyles();
  return (
    <Touchable
      {...accessibility(label, isDisabled)}
      onPress={onPress}
      scale="primary"
      feedback={isQuiet ? 'none' : 'press'}
      style={[isDisabled && styles.disabled, style]}
    >
      <AccentSurface
        cornerRadius={radius.button}
        {...(isDisabled ? {} : { shadow: effects.primaryShadow })}
        style={[styles.center, { minHeight: height }]}
      >
        <ButtonContent label={label} symbol={symbol} color="onAccent" variant="body" />
      </AccentSurface>
    </Touchable>
  );
}

/** White on black, or black on white: the way out of a screen that is over. */
export function InvertedButton(props: ButtonProps) {
  const { label, onPress, symbol, isDisabled = false, style } = props;
  const styles = useStyles();
  return (
    <Touchable
      {...accessibility(label, isDisabled)}
      onPress={onPress}
      scale="primary"
      feedback="press"
      style={[styles.inverted, styles.center, isDisabled && styles.disabled, style]}
    >
      <ButtonContent label={label} symbol={symbol} color="bg" variant="body" />
    </Touchable>
  );
}

export function SecondaryButton(props: ButtonProps) {
  const { label, onPress, symbol, isDisabled = false, style } = props;
  const styles = useStyles();
  return (
    <Touchable
      {...accessibility(label, isDisabled)}
      onPress={onPress}
      scale="primary"
      feedback="press"
      style={[styles.secondary, styles.center, isDisabled && styles.disabled, style]}
    >
      <ButtonContent label={label} symbol={symbol} color="text" variant="bodyRowStrong" />
    </Touchable>
  );
}

export function GlassButton(props: ButtonProps) {
  const { label, onPress, symbol, isDisabled = false, style } = props;
  const styles = useStyles();
  return (
    <Touchable {...accessibility(label, isDisabled)} onPress={onPress} hitSlop={2} style={style}>
      <Glass cornerRadius={GLASS_HEIGHT / 2} style={[styles.glass, styles.center]}>
        <ButtonContent label={label} symbol={symbol} color="accent" variant="subheadStrong" />
      </Glass>
    </Touchable>
  );
}

interface TextButtonProps extends ButtonProps {
  /** Adds a trash: color alone fails with the red accent and for color-blind people. */
  readonly isDestructive?: boolean;
}

export function TextButton(props: TextButtonProps) {
  const { label, onPress, symbol, isDisabled = false, isDestructive = false, style } = props;
  const styles = useStyles();
  const color = isDestructive ? 'danger' : 'accent';
  const icon = symbol ?? (isDestructive ? 'trash' : undefined);
  return (
    <Touchable
      {...accessibility(label, isDisabled)}
      onPress={onPress}
      style={[styles.text, styles.center, isDisabled && styles.disabled, style]}
    >
      <ButtonContent label={label} symbol={icon} color={color} variant="bodyRowStrong" />
    </Touchable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.x8, maxWidth: '100%' },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.x16 },
  disabled: { opacity: effects.disabledOpacity },
  secondary: {
    minHeight: size.primaryButton,
    borderRadius: radius.button,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
  inverted: {
    minHeight: size.primaryButton,
    borderRadius: radius.button,
    borderCurve: 'continuous',
    backgroundColor: colors.text,
  },
  glass: { minHeight: GLASS_HEIGHT },
  text: { minHeight: size.primaryButton },
}));
