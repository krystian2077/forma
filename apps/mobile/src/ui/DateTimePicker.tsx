import { DatePicker, Host } from '@expo/ui/swift-ui';
import { datePickerStyle, labelsHidden, tint } from '@expo/ui/swift-ui/modifiers';

import { useTheme } from './theme/ThemeProvider';

interface DateTimePickerProps {
  readonly accessibilityLabel: string;
  readonly value: Date;
  readonly onChange: (value: Date) => void;
}

/** The compact pickers of the system: a day and a time, each opened by a touch. */
export function DateTimePicker({ accessibilityLabel, value, onChange }: DateTimePickerProps) {
  const { colors, scheme } = useTheme();
  return (
    <Host ignoreSafeArea="all" matchContents alignment="trailing" colorScheme={scheme}>
      <DatePicker
        title={accessibilityLabel}
        selection={value}
        displayedComponents={['date', 'hourAndMinute']}
        range={{ end: new Date() }}
        onDateChange={onChange}
        modifiers={[datePickerStyle('compact'), labelsHidden(), tint(colors.accent)]}
      />
    </Host>
  );
}
