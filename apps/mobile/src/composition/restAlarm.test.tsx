import { act, fireEvent, screen } from '@testing-library/react-native';

import { WorkoutScreen } from '@/features/workout';
import { expoNotifier } from '@/platform/notifications/expoNotifier';
import { setUp, started } from '@/features/workout/testing/setUpWorkout';
import { NativeSurfaces } from './NativeSurfaces';
import { resting, saveSet, show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));

// There is no host tree here that Reanimated could search for the view of an updated component.
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

const openRest = () => fireEvent.press(screen.getByRole('button', { name: /^Przerwa/ }));

describe('the end of a rest', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('rings at the end of the rest only for those who asked for it', async () => {
    const ring = jest.spyOn(expoNotifier, 'ringOnce').mockResolvedValue();
    const silence = jest.spyOn(expoNotifier, 'silence').mockResolvedValue();
    const plan = [{ key: 'pulldown', rest: 60 }];
    const first = await show(started(plan), <WorkoutScreen />, resting);
    await saveSet('45', '12');
    expect(ring).not.toHaveBeenCalled();
    await first.unmount();
    await show(started(plan), <WorkoutScreen />, {
      ...resting,
      'training.restNotification': true,
    });
    await saveSet('45', '12');
    expect(ring).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'rest', title: 'Koniec przerwy' }),
    );
    silence.mockClear();
    await openRest();
    await tap('Pomiń');
    expect(silence).toHaveBeenCalledWith('rest');
  });

  it('a workout that ends while the screen is gone takes the end of its rest along', async () => {
    jest.spyOn(expoNotifier, 'ringOnce').mockResolvedValue();
    const silence = jest.spyOn(expoNotifier, 'silence').mockResolvedValue();
    const world = started([{ key: 'pulldown', rest: 60 }]);
    const first = await show(world, <WorkoutScreen />, {
      ...resting,
      'training.restNotification': true,
    });
    await saveSet('45', '12');
    await first.unmount();
    silence.mockClear();
    await act(async () => void world.store.finish());
    expect(silence).toHaveBeenCalledWith('rest');
  });

  it('without a workout, also after the app was killed mid-rest, nothing can ring', async () => {
    const silence = jest.spyOn(expoNotifier, 'silence').mockResolvedValue();
    await show(setUp(), <NativeSurfaces />);
    expect(silence).toHaveBeenCalledWith('rest');
  });
});
