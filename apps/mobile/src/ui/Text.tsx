import { typography, type TextVariant, type ThemeColors } from '@forma/design';
import {
  Dimensions,
  Platform,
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

/** The tighter of the limit of the style and the limit of the place. */
const tighter = (a: number | undefined, b: number | undefined): number | undefined =>
  a === undefined ? b : b === undefined ? a : Math.min(a, b);

/**
 * The browser preview scales the styles up front (ADR 0044), so it cannot know the limit of a
 * place. This brings such text back to its limit, so the preview shows what the phone shows.
 */
function limitInBrowser(font: TextStyle, styleLimit: number | undefined, limit: number): TextStyle {
  if (Platform.OS !== 'web') return font;
  const { fontScale } = Dimensions.get('window');
  const factor = Math.min(fontScale, limit) / Math.min(fontScale, styleLimit ?? fontScale);
  if (factor >= 1) return font;
  const { fontSize, lineHeight, letterSpacing } = font;
  return {
    ...font,
    ...(fontSize === undefined ? {} : { fontSize: fontSize * factor }),
    ...(lineHeight === undefined ? {} : { lineHeight: lineHeight * factor }),
    ...(letterSpacing === undefined ? {} : { letterSpacing: letterSpacing * factor }),
  };
}

export function Text({
  variant = 'bodyRow',
  color = 'text',
  align,
  isUppercase,
  maxFontSizeMultiplier: placeLimit,
  ...rest
}: TextProps) {
  const {
    maxFontSizeMultiplier: styleLimit,
    ...font
  }: (typeof typography)[TextVariant] & {
    maxFontSizeMultiplier?: number;
  } = typography[variant];
  const maxFontSizeMultiplier = tighter(styleLimit, placeLimit);
  const sized = placeLimit === undefined ? font : limitInBrowser(font, styleLimit, placeLimit);
  const base: TextStyle = {
    ...sized,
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
