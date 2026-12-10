import { duration } from '@forma/design';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useMotion } from './motion/MotionProvider';
import { useTheme } from './theme/ThemeProvider';
import type { TextColor } from './Text';

export type SymbolName = Extract<SymbolViewProps['name'], string>;

interface SymbolProps {
  readonly name: SymbolName;
  readonly size: number;
  readonly color?: TextColor;
  readonly weight?: 'regular' | 'medium' | 'semibold' | 'bold';
}

const CROSSFADE = { full: duration.base, calm: duration.crossfade, none: 0 };
const isAccentColor = (color: TextColor): boolean => color === 'accent' || color === 'onAccent';

/** Decorative by design: the control that contains it carries the label. */
export function Symbol(props: SymbolProps) {
  const { colors } = useTheme();
  const { color = 'text' } = props;
  const tint = colors[color];
  // Only the accent changes at runtime, so only it pays for the cross-fade (docs/10 #11).
  return isAccentColor(color) ? (
    <AccentSymbol {...props} tint={tint} />
  ) : (
    <Plain {...props} tint={tint} />
  );
}

function Plain({ name, size, weight = 'semibold', tint }: SymbolProps & { readonly tint: string }) {
  return (
    <SymbolView
      name={name}
      size={size}
      weight={weight}
      tintColor={tint}
      accessibilityElementsHidden
    />
  );
}

/**
 * A native symbol cannot tween its tint, so the old one fades out over the new one: the same
 * 250 ms the text and surfaces of the accent take.
 */
function AccentSymbol(props: SymbolProps & { readonly tint: string }) {
  const { tint } = props;
  const motion = useMotion();
  const shown = useRef(tint);
  const [previous, setPrevious] = useState<string | null>(null);
  const fade = useSharedValue(0);
  const fading = useAnimatedStyle(() => ({ opacity: fade.get() }));

  useEffect(() => {
    if (shown.current === tint) return;
    const old = shown.current;
    shown.current = tint;
    if (CROSSFADE[motion] === 0) return;
    setPrevious(old);
    fade.set(1);
    fade.set(
      withTiming(0, { duration: CROSSFADE[motion] }, (finished) => {
        if (finished) scheduleOnRN(setPrevious, null);
      }),
    );
  }, [tint, motion, fade]);

  return (
    <View>
      <Plain {...props} />
      {previous ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, fading]}>
          <Plain {...props} tint={previous} />
        </Animated.View>
      ) : null}
    </View>
  );
}
