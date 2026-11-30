import { layout, spacing } from '@forma/design';
import { ScrollView } from 'react-native';

import { Chip } from './Chip';
import { makeStyles } from './theme/makeStyles';

interface ChipRowProps<Value> {
  readonly options: readonly { readonly value: Value; readonly label: string }[];
  readonly value: Value;
  readonly onChange: (value: Value) => void;
}

/** One choice out of many; scrolls to the edges of the screen. */
export function ChipRow<Value extends string | number | null>(props: ChipRowProps<Value>) {
  const { options, value, onChange } = props;
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.row}
      contentContainerStyle={styles.content}
    >
      {options.map((option) => (
        <Chip
          key={String(option.value)}
          label={option.label}
          isSelected={option.value === value}
          onPress={() => onChange(option.value)}
        />
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexGrow: 0, marginHorizontal: -layout.screenMargin },
  content: { gap: spacing.x8, paddingHorizontal: layout.screenMargin, paddingVertical: spacing.x2 },
}));
