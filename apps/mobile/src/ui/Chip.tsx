import { layout, radius, size, spacing } from '@forma/design';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AccentSurface } from './AccentSurface';
import { Glass } from './Glass';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

interface ChipProps {
  readonly label: string;
  readonly isSelected: boolean;
  readonly onPress: () => void;
  /** When the label alone says too little to a screen reader. */
  readonly accessibilityLabel?: string;
}

const HIT_SLOP = { top: 5, bottom: 5 };

export function Chip({ label, isSelected, onPress, accessibilityLabel }: ChipProps) {
  const styles = useStyles();
  return (
    <Touchable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      feedback="selection"
      hitSlop={HIT_SLOP}
    >
      {isSelected ? (
        <AccentSurface cornerRadius={radius.chip} style={styles.chip}>
          <Text variant="calloutStrong" color="onAccent">
            {label}
          </Text>
        </AccentSurface>
      ) : (
        <Glass cornerRadius={radius.chip} style={styles.chip}>
          <Text variant="calloutStrong">{label}</Text>
        </Glass>
      )}
    </Touchable>
  );
}

interface DayChipProps extends ChipProps {
  readonly caption?: string;
  /** Spoken instead of the abbreviation, e.g. "poniedziałek". */
  readonly accessibilityLabel: string;
}

export function DayChip(props: DayChipProps) {
  const { label, caption, isSelected, onPress, accessibilityLabel } = props;
  const styles = useStyles();
  return (
    <Touchable
      accessibilityLabel={[accessibilityLabel, caption].filter(Boolean).join(', ')}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      feedback="selection"
      style={[styles.day, caption ? styles.dayWithCaption : null]}
    >
      {isSelected ? (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.dayFill}>
          <AccentSurface cornerRadius={radius.dayChip} sheen="none" style={styles.fill} />
        </Animated.View>
      ) : null}
      <View style={styles.dayContent}>
        <Text variant="calloutStrong" color={isSelected ? 'onAccent' : 'textSecondary'}>
          {label}
        </Text>
        {caption ? (
          <Text variant="micro" color={isSelected ? 'onAccent' : 'textSecondary'} numberOfLines={1}>
            {caption}
          </Text>
        ) : null}
      </View>
    </Touchable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  chip: {
    minHeight: size.chip,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    flex: 1,
    minWidth: layout.minTouchTarget,
    minHeight: size.dayChip,
    borderRadius: radius.dayChip,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    justifyContent: 'center',
  },
  dayWithCaption: { minHeight: size.dayChipWithCaption },
  dayFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  fill: { flex: 1 },
  dayContent: { alignItems: 'center', gap: spacing.x2 },
}));
