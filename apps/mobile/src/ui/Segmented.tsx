import { Host, Picker, Text } from '@expo/ui/swift-ui';
import { labelsHidden, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { size } from '@forma/design';
import type { DimensionValue } from 'react-native';

import { useHaptics } from './feedback/HapticsProvider';
import { useTheme } from './theme/ThemeProvider';

interface SegmentOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

interface SegmentedProps<T extends string> {
  readonly accessibilityLabel: string;
  readonly options: readonly SegmentOption<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  /** A segmented SwiftUI picker collapses without an explicit width. */
  readonly width?: DimensionValue;
}

export function Segmented<T extends string>(props: SegmentedProps<T>) {
  const { accessibilityLabel, options, value, onChange, width = '100%' } = props;
  const { scheme } = useTheme();
  const haptics = useHaptics();
  const select = (next: T): void => {
    if (next === value) return;
    haptics.selection();
    onChange(next);
  };
  return (
    <Host
      ignoreSafeArea="all"
      colorScheme={scheme}
      alignment="center"
      style={{ width, height: size.segment }}
    >
      <Picker
        label={accessibilityLabel}
        selection={value}
        onSelectionChange={select}
        modifiers={[pickerStyle('segmented'), labelsHidden()]}
      >
        {options.map((option) => (
          <Text key={option.value} modifiers={[tag(option.value)]}>
            {option.label}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}
