import { layout, radius, spacing } from '@forma/design';
import { TextInput, View } from 'react-native';

import { Symbol } from './Symbol';
import { makeStyles } from './theme/makeStyles';
import { useTheme } from './theme/ThemeProvider';
import { Touchable } from './Touchable';

const ICON = 16;

interface SearchFieldProps {
  readonly placeholder: string;
  readonly clearLabel: string;
  readonly value: string;
  readonly onChange: (text: string) => void;
}

export function SearchField({ placeholder, clearLabel, value, onChange }: SearchFieldProps) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  return (
    <View style={styles.field}>
      <Symbol name="magnifyingglass" size={ICON} color="textSecondary" />
      <TextInput
        accessibilityLabel={placeholder}
        autoCorrect={false}
        keyboardAppearance={scheme}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        returnKeyType="search"
        value={value}
        onChangeText={onChange}
        style={styles.input}
      />
      {value ? (
        <Touchable accessibilityLabel={clearLabel} hitSlop={14} onPress={() => onChange('')}>
          <Symbol name="xmark" size={12} color="textSecondary" />
        </Touchable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x8,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.x14,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: spacing.x10 },
}));
