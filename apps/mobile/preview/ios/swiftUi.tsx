import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Pressable, Text as NativeText, View, type ViewProps } from 'react-native';

const COLORS = { on: '#4C7DFF', off: '#39393D', knob: '#FFFFFF', chosen: '#636366' };

type Modifier = { readonly tag?: string; readonly tint?: string } | null;

interface HostProps {
  readonly style?: ViewProps['style'];
  readonly children?: ReactNode;
}

export const Host = ({ style, children }: HostProps) => <View style={style}>{children}</View>;

interface ToggleProps {
  readonly label: string;
  readonly isOn: boolean;
  readonly onIsOnChange: (isOn: boolean) => void;
  readonly modifiers?: readonly Modifier[];
}

export const Toggle = ({ label, isOn, onIsOnChange, modifiers = [] }: ToggleProps) => {
  const tint = modifiers.find((one) => one?.tint)?.tint ?? COLORS.on;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: isOn }}
      onPress={() => onIsOnChange(!isOn)}
      style={{
        width: 63,
        height: 28,
        padding: 2,
        borderRadius: 14,
        backgroundColor: isOn ? tint : COLORS.off,
        alignItems: isOn ? 'flex-end' : 'flex-start',
      }}
    >
      <View style={{ width: 37, height: 24, borderRadius: 12, backgroundColor: COLORS.knob }} />
    </Pressable>
  );
};

interface TextProps {
  readonly children?: ReactNode;
  readonly modifiers?: readonly Modifier[];
}

export const Text = ({ children }: TextProps) => (
  <NativeText style={{ color: COLORS.knob, fontSize: 13 }}>{children}</NativeText>
);

interface PickerProps {
  readonly label: string;
  readonly selection: string;
  readonly onSelectionChange: (value: never) => void;
  readonly children?: ReactNode;
}

export const Picker = ({ label, selection, onSelectionChange, children }: PickerProps) => {
  const options = Children.toArray(children).filter((child): child is ReactElement<TextProps> =>
    isValidElement(child),
  );
  return (
    <View
      accessibilityLabel={label}
      style={{ flexDirection: 'row', flex: 1, borderRadius: 16, backgroundColor: COLORS.off }}
    >
      {options.map((option) => {
        const value = option.props.modifiers?.find((one) => one?.tag)?.tag ?? '';
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            // SwiftUI names each segment by its text; so does the stand-in.
            accessibilityLabel={String(option.props.children ?? '')}
            accessibilityState={{ selected: value === selection }}
            onPress={() => onSelectionChange(value as never)}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 16,
              backgroundColor: value === selection ? COLORS.chosen : 'transparent',
            }}
          >
            {option}
          </Pressable>
        );
      })}
    </View>
  );
};

interface DatePickerProps {
  readonly title: string;
  readonly selection: Date;
  readonly onDateChange: (date: Date) => void;
}

const two = (value: number) => String(value).padStart(2, '0');

/** The picker of the browser; looks different, returns the same. */
export const DatePicker = ({ title, selection, onDateChange }: DatePickerProps) => {
  const day = `${selection.getFullYear()}-${two(selection.getMonth() + 1)}-${two(selection.getDate())}`;
  return (
    <input
      type="datetime-local"
      aria-label={title}
      value={`${day}T${two(selection.getHours())}:${two(selection.getMinutes())}`}
      onChange={({ currentTarget }) => {
        const date = new Date(currentTarget.value);
        if (!Number.isNaN(date.getTime())) onDateChange(date);
      }}
      style={{ background: COLORS.off, color: COLORS.knob, border: 0, borderRadius: 8, padding: 6 }}
    />
  );
};
