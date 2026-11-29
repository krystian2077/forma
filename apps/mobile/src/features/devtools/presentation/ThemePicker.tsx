import { ACCENT_NAMES, createTheme, size, spacing, type BackgroundName } from '@forma/design';
import { View } from 'react-native';

import { Segmented, Touchable, useTheme, useThemeControls } from '@/ui';

const BACKGROUNDS: readonly { value: BackgroundName; label: string }[] = [
  { value: 'black', label: 'Czarne' },
  { value: 'graphite', label: 'Grafit' },
  { value: 'light', label: 'Jasny' },
];
const RING = 2;

export function ThemePicker() {
  const { choice, change } = useThemeControls();
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.x12, marginTop: spacing.x14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {ACCENT_NAMES.map((accent) => {
          const isSelected = accent === choice.accent;
          const swatch = createTheme({ ...choice, accent }).colors.accent;
          return (
            <Touchable
              key={accent}
              accessibilityLabel={accent}
              accessibilityState={{ selected: isSelected }}
              feedback="selection"
              hitSlop={5}
              onPress={() => change({ accent })}
              style={{
                width: size.chip,
                height: size.chip,
                borderRadius: size.chip / 2,
                backgroundColor: swatch,
                borderWidth: RING,
                borderColor: isSelected ? colors.text : colors.bgTransparent,
              }}
            />
          );
        })}
      </View>
      <Segmented
        accessibilityLabel="Tło"
        options={BACKGROUNDS}
        value={choice.background}
        onChange={(background) => change({ background })}
      />
    </View>
  );
}
