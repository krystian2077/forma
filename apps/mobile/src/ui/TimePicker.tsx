import { DatePicker, Host } from '@expo/ui/swift-ui';
import { datePickerStyle, labelsHidden, tint } from '@expo/ui/swift-ui/modifiers';

import { useTheme } from './theme/ThemeProvider';

interface TimePickerProps {
  readonly accessibilityLabel: string;
  readonly value: Date;
  readonly onChange: (value: Date) => void;
}

/** The compact picker of the system, only for the time of a day. */
export function TimePicker({ accessibilityLabel, value, onChange }: TimePickerProps) {
  const { colors, scheme } = useTheme();
  return (
    <Host ignoreSafeArea="all" matchContents alignment="trailing" colorScheme={scheme}>
      <DatePicker
        title={accessibilityLabel}
        selection={value}
        displayedComponents={['hourAndMinute']}
        onDateChange={onChange}
        modifiers={[datePickerStyle('compact'), labelsHidden(), tint(colors.accent)]}
      />
    </Host>
  );
}
