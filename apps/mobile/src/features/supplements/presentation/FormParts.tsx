import { radius, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { TextInput, View } from 'react-native';

import { makeStyles, SettingsSectionLabel, useTheme } from '@/ui';

export function Part({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.part}>
      <SettingsSectionLabel title={title} />
      {children}
    </View>
  );
}

interface FieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (text: string) => void;
  readonly isNumber?: boolean;
  readonly maxLength?: number;
}

export function Field({ label, value, onChange, isNumber = false, maxLength }: FieldProps) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  return (
    <TextInput
      accessibilityLabel={label}
      autoCorrect={false}
      keyboardAppearance={scheme}
      keyboardType={isNumber ? 'decimal-pad' : 'default'}
      maxLength={maxLength}
      placeholderTextColor={colors.textTertiary}
      returnKeyType="done"
      value={value}
      onChangeText={onChange}
      style={styles.input}
    />
  );
}

const useStyles = makeStyles(({ colors }) => ({
  part: { marginTop: spacing.x16, gap: spacing.x8 },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.x16,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    color: colors.text,
    fontSize: 17,
  },
}));
