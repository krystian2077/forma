import { radius, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { TextInput, View } from 'react-native';

import { SettingsSectionLabel } from './Headers';
import { makeStyles } from './theme/makeStyles';
import { useTheme } from './theme/ThemeProvider';

export function FormPart({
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

interface FormFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (text: string) => void;
  readonly isNumber?: boolean;
  readonly isLong?: boolean;
  readonly maxLength?: number;
  readonly placeholder?: string;
}

export function FormField(props: FormFieldProps) {
  const {
    label,
    value,
    onChange,
    isNumber = false,
    isLong = false,
    maxLength,
    placeholder,
  } = props;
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
      returnKeyType={isLong ? 'default' : 'done'}
      multiline={isLong}
      placeholder={placeholder}
      value={value}
      onChangeText={onChange}
      style={[styles.input, isLong && styles.long]}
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
  long: { minHeight: 110, paddingVertical: spacing.x12, textAlignVertical: 'top' },
}));
