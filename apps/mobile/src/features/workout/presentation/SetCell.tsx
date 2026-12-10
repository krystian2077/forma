import { radius, size } from '@forma/design';
import { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { makeStyles, Text, Touchable, useMotion } from '@/ui';

import { shownText, type CellKey, type Field, type SetDraft } from '../domain/setDraft';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

const BLINK_MS = 500;
const CURSOR_HEIGHT = 24;
const EMPTY = '–';

const variantOf = (isSide: boolean) => (isSide ? 'setValueSide' : 'setValue');

function Cursor() {
  const styles = useStyles();
  const opacity = useSharedValue(1);
  const isStill = useMotion() === 'none';
  useEffect(() => {
    // Without animations the cursor stands still, like with reduced motion on iOS.
    if (isStill) return;
    const blink = withSequence(
      withTiming(1, { duration: BLINK_MS }),
      withTiming(0, { duration: 0 }),
      withTiming(0, { duration: BLINK_MS }),
    );
    opacity.set(withRepeat(blink, -1));
    return () => cancelAnimation(opacity);
  }, [opacity, isStill]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[styles.cursor, style]} />;
}

/** As one reads it: a time has its colon, an added weight its plus. */
function typedText(draft: SetDraft | null, cell: CellKey): string {
  const field = cell.slice(cell.indexOf('.') + 1) as Field;
  return shownText(field, draft?.cells[cell] ?? '', draft?.load);
}

interface DraftCellProps {
  readonly cell: CellKey;
  /** Spoken, for example "Seria 2, kilogramy". */
  readonly label: string;
  /** One side of a set is drawn a little smaller. */
  readonly isSide: boolean;
}

/** The only part of the screen that a digit draws again. */
export const DraftCell = memo(function DraftCell({ cell, label, isSide }: DraftCellProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const text = useWorkout((view) => typedText(view?.draft ?? null, cell));
  const isActive = useWorkout((view) => view?.draft?.active === cell);
  return (
    <Touchable
      accessibilityLabel={label}
      accessibilityValue={{ text: text || t('workout.emptyField') }}
      accessibilityState={{ selected: isActive }}
      scale="none"
      onPress={() => store.focus(cell)}
      style={[styles.cell, isSide && styles.side, isActive && styles.active]}
    >
      {text ? <Text variant={variantOf(isSide)}>{text}</Text> : null}
      {!text && isActive ? <Cursor /> : null}
      {!text && !isActive ? (
        <Text variant={variantOf(isSide)} color="fill2">
          {EMPTY}
        </Text>
      ) : null}
    </Touchable>
  );
});

interface StillCellProps {
  readonly text: string | undefined;
  readonly isSide: boolean;
}

/** A saved value snaps into its place; an empty one waits for its turn. */
export const StillCell = memo(function StillCell({ text, isSide }: StillCellProps) {
  const styles = useStyles();
  const isFull = useMotion() === 'full';
  return (
    <View style={[styles.cell, isSide && styles.side]}>
      {text ? (
        <Animated.View {...(isFull ? { entering: FadeInDown.duration(150) } : {})}>
          <Text variant={variantOf(isSide)}>{text}</Text>
        </Animated.View>
      ) : (
        <Text variant={variantOf(isSide)} color="fill2">
          {EMPTY}
        </Text>
      )}
    </View>
  );
});

const useStyles = makeStyles(({ colors }) => ({
  cell: {
    flex: 1,
    minHeight: size.setCell,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  side: { minHeight: size.setCellSide },
  active: { boxShadow: `0px 0px 0px 2px ${colors.accent}` },
  cursor: { width: 2, height: CURSOR_HEIGHT, backgroundColor: colors.accent },
}));
