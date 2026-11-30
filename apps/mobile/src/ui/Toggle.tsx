import { Host, Toggle as NativeToggle } from '@expo/ui/swift-ui';
import { disabled, labelsHidden, tint } from '@expo/ui/swift-ui/modifiers';

import { useHaptics } from './feedback/HapticsProvider';
import { useTheme } from './theme/ThemeProvider';

interface ToggleProps {
  readonly accessibilityLabel: string;
  readonly isOn: boolean;
  readonly isDisabled?: boolean;
  readonly onChange: (isOn: boolean) => void;
}

/** The real system switch, so touch, VoiceOver and future iOS looks come for free. */
export function Toggle(props: ToggleProps) {
  const { accessibilityLabel, isOn, isDisabled = false, onChange } = props;
  const { colors, scheme } = useTheme();
  const haptics = useHaptics();
  const change = (next: boolean): void => {
    haptics.selection();
    onChange(next);
  };
  // Otherwise SwiftUI moves the control out of the status bar area while the list scrolls.
  return (
    <Host ignoreSafeArea="all" matchContents alignment="trailing" colorScheme={scheme}>
      <NativeToggle
        label={accessibilityLabel}
        isOn={isOn}
        onIsOnChange={change}
        modifiers={[labelsHidden(), tint(colors.accent), disabled(isDisabled)]}
      />
    </Host>
  );
}
