import { typography, type TextVariant, type ThemeColors } from '@forma/design';
import {
  Text as NativeText,
  type TextProps as NativeTextProps,
  type TextStyle,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useAnimatedColor } from './motion/useAnimatedColor';
import { useTheme } from './theme/ThemeProvider';

type ColorToken = {
  [K in keyof ThemeColors]: ThemeColors[K] extends string ? K : never;
}[keyof ThemeColors];

export type TextColor = ColorToken;

export interface TextProps extends Omit<NativeTextProps, 'style'> {
  readonly variant?: TextVariant;
  readonly color?: TextColor;
  readonly align?: TextStyle['textAlign'];
  readonly isUppercase?: boolean;
  /** A color of a thing, for example of a supplement, instead of one of the theme. */
  readonly tint?: string;
  readonly style?: TextStyle;
}

const isAccentColor = (color: TextColor): boolean => color === 'accent' || color === 'onAccent';

export function Text({
  variant = 'bodyRow',
  color = 'text',
  align,
  isUppercase,
  ...rest
}: TextProps) {
  const {
    maxFontSizeMultiplier,
    ...font
  }: (typeof typography)[TextVariant] & {
    maxFontSizeMultiplier?: number;
  } = typography[variant];
  const base: TextStyle = {
    ...font,
    ...(align ? { textAlign: align } : {}),
    ...(isUppercase ? { textTransform: 'uppercase' } : {}),
    ...rest.style,
  };
  const limits = maxFontSizeMultiplier === undefined ? {} : { maxFontSizeMultiplier };
  // Only accent text ever changes color at runtime, so only it pays for an animated style.
  return isAccentColor(color) ? (
    <AccentText {...rest} {...limits} color={color} style={base} />
  ) : (
    <PlainText {...rest} {...limits} color={color} style={base} />
  );
}

interface ResolvedTextProps extends Omit<NativeTextProps, 'style'> {
  readonly color: TextColor;
  readonly tint?: string;
  readonly style: TextStyle;
}

function PlainText({ color, tint, style, ...rest }: ResolvedTextProps) {
  const { colors } = useTheme();
  return <NativeText {...rest} style={[style, { color: tint ?? colors[color] }]} />;
}

function AccentText({ color, style, ...rest }: ResolvedTextProps) {
  const { colors } = useTheme();
  const animated = useAnimatedColor(colors[color]);
  const animatedStyle = useAnimatedStyle(() => ({ color: animated.get() }));
  return <Animated.Text {...rest} style={[style, animatedStyle]} />;
}
