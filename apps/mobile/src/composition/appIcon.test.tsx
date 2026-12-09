import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as AppIcons from 'expo-alternate-app-icons';

import { AppearanceScreen } from '@/features/preferences';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { show } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

const toggle = (name: string, isOn: boolean) =>
  act(async () =>
    screen.container
      .queryAll(({ type, props }) => type === 'Toggle' && props['label'] === name)[0]
      ?.props['onIsOnChange'](isOn),
  );

describe('the icon of the app', () => {
  it('changes the icon with the color, only when asked and only on a tap', async () => {
    const icons = jest.requireMock<typeof AppIcons>('expo-alternate-app-icons');
    const { setting } = await show(setUp(), <AppearanceScreen />);
    expect(icons.setAlternateAppIcon).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('radio', { name: 'Różowy' }));
    expect(icons.setAlternateAppIcon).toHaveBeenLastCalledWith('Pink');
    jest.mocked(icons.getAppIconName).mockReturnValue('Pink');
    await toggle('Ikona w kolorze aplikacji', false);
    expect(setting('appearance.iconFollowsAccent')).toBe(false);
    expect(icons.setAlternateAppIcon).toHaveBeenLastCalledWith(null);
    jest.mocked(icons.getAppIconName).mockReturnValue(null);
    jest.mocked(icons.setAlternateAppIcon).mockClear();
    await fireEvent.press(screen.getByRole('radio', { name: 'Zielony' }));
    expect(icons.setAlternateAppIcon).not.toHaveBeenCalled();
  });
});
