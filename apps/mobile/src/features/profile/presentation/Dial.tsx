import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles, Text, Touchable } from '@/ui';

const BUTTON = 54;

interface Step {
  /** Spoken: "Co 1 kg". */
  readonly label: string;
  /** Written on the button, without a sign: "1". */
  readonly text: string;
  readonly by: number;
}

interface DialProps {
  readonly value: string;
  readonly unit: string;
  /** The coarse step and the fine one. */
  readonly steps: readonly [Step, Step];
  readonly onChange: (by: number) => void;
}

/** A large number between a coarse and a fine step in both directions. */
export function Dial({ value, unit, steps: [coarse, fine], onChange }: DialProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const button = ({ label, text, by }: Step, sign: 1 | -1) => (
    <Touchable
      accessibilityLabel={`${label}: ${t(sign < 0 ? 'plan.less' : 'plan.more')}`}
      feedback="selection"
      onPress={() => onChange(by * sign)}
      style={styles.button}
    >
      <Text variant="calloutStrong">{`${sign < 0 ? '−' : '+'}${text}`}</Text>
    </Touchable>
  );
  return (
    <View style={styles.dial}>
      <View accessible accessibilityLiveRegion="polite" style={styles.value}>
        <Text variant="title1">{value}</Text>
        <Text variant="bodyRowStrong" color="textSecondary">
          {unit}
        </Text>
      </View>
      <View style={styles.buttons}>
        {button(coarse, -1)}
        {button(fine, -1)}
        {button(fine, 1)}
        {button(coarse, 1)}
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  dial: { gap: spacing.x14, paddingVertical: spacing.x10 },
  value: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: spacing.x6,
  },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: spacing.x10 },
  button: {
    minWidth: BUTTON,
    minHeight: BUTTON,
    borderRadius: BUTTON / 2,
    paddingHorizontal: spacing.x6,
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
