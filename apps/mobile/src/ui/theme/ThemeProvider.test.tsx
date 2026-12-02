import { contrast } from '@forma/design';
import { render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Text } from 'react-native';

import { ThemeProvider, useTheme } from './ThemeProvider';

function Colors() {
  const { colors } = useTheme();
  return <Text>{`${colors.accent} ${colors.onAccent} ${colors.bg}`}</Text>;
}

const shown = () => String(screen.getByText(/^#/).props.children).split(' ') as `#${string}`[];

it.each([false, true])(
  '"Increase Contrast" %s: the accent reads as text only when asked',
  async (isOn) => {
    jest.spyOn(AccessibilityInfo, 'isDarkerSystemColorsEnabled').mockResolvedValue(isOn);
    await render(
      <ThemeProvider choice={{ accent: 'blue', background: 'light' }} onChange={() => undefined}>
        <Colors />
      </ThemeProvider>,
    );
    await waitFor(() => {
      const [accent = '#000000', onAccent = '#000000', bg = '#000000'] = shown();
      const isLegible = contrast(accent, bg) >= 4.5 && contrast(onAccent, accent) >= 4.5;
      expect(isLegible).toBe(isOn);
    });
  },
);
