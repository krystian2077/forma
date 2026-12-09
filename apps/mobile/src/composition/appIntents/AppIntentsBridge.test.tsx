import { act, screen } from '@testing-library/react-native';
import * as AppIntents from 'expo-app-intents';
import { useRouter } from 'expo-router';
import type * as React from 'react';

import { setUp } from '@/features/workout/testing/setUpWorkout';

import { show } from '../testing/showWorkout';
import { AppIntentsBridge } from './AppIntentsBridge';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: () => ({}),
  useRouter: jest.fn(),
}));

const router = { navigate: jest.fn(), push: jest.fn(), back: jest.fn() };
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
});

/** What iOS kept for the app while it was closed. */
async function arrive(...names: string[]) {
  const handler = jest.mocked(AppIntents.useAppIntents).mock.calls.at(-1)?.[0];
  const pending = names.map((name, index) => ({
    id: `intent-${index}`,
    name,
    params: {},
    createdAt: 0,
  }));
  await act(async () => handler?.(pending, null));
}

describe('the shortcuts of the iPhone', () => {
  it('start the training of today once, open it and listen for a set', async () => {
    const world = setUp();
    const { speech } = await show(world, <AppIntentsBridge />, { 'modules.voice': true });
    await arrive('saveSetByVoice', 'saveSetByVoice');
    expect(world.store.view()?.exercise.name).toBeTruthy();
    expect(router.navigate).toHaveBeenCalledWith('/workout/session');
    expect(speech.starts).toBeGreaterThan(0);
    expect(AppIntents.removePendingInvocationAsync).toHaveBeenCalledWith('intent-0');
    expect(AppIntents.removePendingInvocationAsync).toHaveBeenCalledWith('intent-1');
    expect(screen.toJSON()).toBeNull();
  });

  it('open Suplementy only with the module, and drop what they do not know', async () => {
    await show(setUp(), <AppIntentsBridge />);
    await arrive('openSupplements', 'orderPizza');
    expect(router.navigate).toHaveBeenCalledWith('/');
    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(AppIntents.removePendingInvocationAsync).toHaveBeenCalledWith('intent-1');
  });
});
