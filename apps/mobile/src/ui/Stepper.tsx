import { radius, spacing } from '@forma/design';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Card } from './Card';
import { Symbol } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

const BUTTON = 30;
const ICON = 13;

interface StepperProps {
  readonly label: string;
  readonly value: string;
  /** Spoken names of the two buttons. */
  readonly labels: { readonly less: string; readonly more: string };
  readonly onChange: (by: 1 | -1) => void;
  readonly style?: StyleProp<ViewStyle>;
}

/** A number changed by one step; the range decides its owner. */
export function Stepper({ label, value, labels, onChange, style }: StepperProps) {
  const styles = useStyles();
  const button = (by: 1 | -1) => (
    <Touchable
      accessibilityLabel={`${label}: ${by < 0 ? labels.less : labels.more}`}
      feedback="selection"
      hitSlop={7}
      onPress={() => onChange(by)}
      style={styles.button}
    >
      <Symbol name={by < 0 ? 'minus' : 'plus'} size={ICON} />
    </Touchable>
  );
  return (
    <Card cornerRadius={radius.cardSmall} style={[styles.card, style]}>
      <Text variant="captionStrong" color="textTertiary" isUppercase>
        {label}
      </Text>
      <View style={styles.row}>
        {button(-1)}
        <Text
          variant="title3"
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLiveRegion="polite"
          style={styles.value}
        >
          {value}
        </Text>
        {button(1)}
      </View>
    </Card>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: { padding: spacing.x12, gap: spacing.x6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.x6 },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    backgroundColor: colors.fill2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { flex: 1 },
}));
