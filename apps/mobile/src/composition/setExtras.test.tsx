import { act, screen } from '@testing-library/react-native';

import { WorkoutScreen } from '@/features/workout';
import { started } from '@/features/workout/testing/setUpWorkout';

import { field, saveSet, show, tap, typeKeys } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

describe('extras of the screen of a set, for those who turn them on', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('± changes the field by 2,5 kg or a repetition, and never fills an empty one', async () => {
    await show(started(), <WorkoutScreen />, { 'training.nudge': true });
    expect(screen.queryByRole('button', { name: '+2,5 kg' })).toBeNull();
    await typeKeys('45');
    await tap('+2,5 kg');
    expect(field('Seria 1, kilogramy')).toBe('47,5');
    await tap('−2,5 kg');
    await tap('−2,5 kg');
    expect(field('Seria 1, kilogramy')).toBe('42,5');
  });

  it('shows every set of the last time while the fields stay empty', async () => {
    const world = started();
    const first = await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    await saveSet('45', '10');
    await first.unmount();
    await act(async () => {
      world.store.finish();
      world.store.start('day');
    });
    await show(world, <WorkoutScreen />, { 'training.lastResultAtSet': true });
    expect(screen.getByText('Ostatnio: 45 × 12 · 45 × 10')).toBeTruthy();
    expect(field('Seria 1, kilogramy')).toBe('puste');
  });
});
