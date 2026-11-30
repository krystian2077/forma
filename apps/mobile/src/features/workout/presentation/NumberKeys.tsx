import { duration, radius, size, spacing } from '@forma/design';
import { memo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { makeStyles, Symbol, Text, useHaptics } from '@/ui';

import type { Key } from '../domain/setDraft';

const DIGITS: readonly Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ERASE_ICON = 22;

interface KeyButtonProps {
  readonly label: string;
  readonly onTouch: () => void;
  readonly onHold?: () => void;
  readonly isPlain?: boolean;
  readonly children: ReactNode;
}

/** Answers when the finger lands, not when it leaves: that is what makes it feel instant. */
const KeyButton = memo(function KeyButton(props: KeyButtonProps) {
  const { label, onTouch, onHold, isPlain = false, children } = props;
  const styles = useStyles();
  const light = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ opacity: light.get() }));
  return (
    <Pressable
      accessibilityRole="keyboardkey"
      accessibilityLabel={label}
      onAccessibilityTap={onTouch}
      onLongPress={onHold}
      onPressIn={() => {
        light.set(1);
        onTouch();
      }}
      onPressOut={() => light.set(withTiming(0, { duration: duration.key }))}
      style={[styles.key, !isPlain && styles.filled]}
    >
      <Animated.View pointerEvents="none" style={[styles.light, style]} />
      {children}
    </Pressable>
  );
});

interface NumberKeysProps {
  /** False when the key has no place in the field. */
  readonly onKey: (key: Key) => boolean;
  readonly onErase: () => void;
  readonly onClear: () => void;
}

/** Digits stay mounted and never read what is typed, so typing does not draw them again. */
export const NumberKeys = memo(function NumberKeys({ onKey, onErase, onClear }: NumberKeysProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const digit = (key: Key) => (
    <KeyButton
      key={key}
      label={key === ',' ? t('workout.comma') : key}
      onTouch={() => (onKey(key) ? haptics.selection() : haptics.error())}
      isPlain={key === ','}
    >
      <Text variant="keypad">{key}</Text>
    </KeyButton>
  );
  const erase = () => {
    onErase();
    haptics.selection();
  };
  return (
    <View style={styles.keys}>
      {DIGITS.map(digit)}
      {digit(',')}
      {digit('0')}
      <KeyButton label={t('workout.erase')} onTouch={erase} onHold={onClear} isPlain>
        <Symbol name="delete.left" size={ERASE_ICON} color="textOnCardDim" />
      </KeyButton>
    </View>
  );
});

const useStyles = makeStyles(({ colors }) => ({
  keys: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x8 },
  key: {
    // Three in a row, whatever the width: the basis leaves room for two gaps.
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: size.key,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { backgroundColor: colors.fill1 },
  light: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.keyPressed,
  },
}));
