import { act, screen } from '@testing-library/react-native';
import type * as Router from 'expo-router';
import type * as RouterTesting from 'expo-router/testing-library';
import { useState } from 'react';
import { Text } from 'react-native';

import { AppNavigator } from './AppNavigator';

// The gates are what is tested here, so the router has to be the real one.
jest.unmock('expo-router');
jest.unmock('react-native-safe-area-context');
const { renderRouter } = jest.requireActual<typeof RouterTesting>('expo-router/testing-library');
const { router, Stack } = jest.requireActual<typeof Router>('expo-router');

function page(name: string) {
  const Page = () => <Text>{name}</Text>;
  return Page;
}

async function setUp(startsSignedIn: boolean) {
  let setSignedIn: (isSignedIn: boolean) => void = () => undefined;
  function Root() {
    const [isSignedIn, set] = useState(startsSignedIn);
    setSignedIn = set;
    return <AppNavigator isSignedIn={isSignedIn} />;
  }
  await renderRouter({
    _layout: Root,
    '(tabs)/index': page('tabs'),
    '(auth)/welcome': page('welcome'),
    'workout/session': page('workout'),
    'workout/finish': page('finish'),
    'workout/customize': page('customize'),
    '(tabs)/_layout': () => <Stack />,
    '(tabs)/history': page('history'),
    'history/[id]': page('details'),
    'history/edit': page('edit'),
    'history/remove': page('remove'),
    'history/add-exercise': page('add'),
    'history/records': page('records'),
    'exercise/[id]': page('exercise'),
    '(dev)/gallery': page('gallery'),
    '(dev)/gallery-sheet': page('sheet'),
  });
  const change = (isSignedIn: boolean) => act(async () => setSignedIn(isSignedIn));
  const open = () => act(async () => router.push('/gallery'));
  return { change, open };
}

describe('the gates of the app', () => {
  it('show the welcome screen to a new person and nothing else', async () => {
    await setUp(false);
    expect(screen.getByText('welcome')).toBeTruthy();
    expect(screen.queryByText('tabs')).toBeNull();
  });

  it('let a signed-in person straight in', async () => {
    await setUp(true);
    expect(screen.getByText('tabs')).toBeTruthy();
    expect(screen.queryByText('welcome')).toBeNull();
  });

  it('open after signing in, without a way back to the welcome screen', async () => {
    const { change } = await setUp(false);
    await change(true);
    expect(screen.getByText('tabs')).toBeTruthy();
    expect(screen.queryByText('welcome')).toBeNull();
    expect(router.canGoBack()).toBe(false);
  });

  it('lead to the welcome screen after signing out', async () => {
    const { change } = await setUp(true);
    await change(false);
    expect(screen.getByText('welcome')).toBeTruthy();
  });

  it('do so also from a screen opened above the tabs', async () => {
    const { change, open } = await setUp(true);
    await open();
    expect(screen.getByText('gallery')).toBeTruthy();
    await change(false);
    expect(screen.queryByText('gallery')).toBeNull();
    expect(screen.getByText('welcome')).toBeTruthy();
    expect(router.canGoBack()).toBe(false);
  });

  it('lead from the sheet above a workout back to the tabs', async () => {
    await setUp(true);
    await act(async () => router.push('/workout/session'));
    await act(async () => router.push('/workout/finish'));
    expect(screen.getByText('finish')).toBeTruthy();
    await act(async () => router.dismissTo('/'));
    expect(screen.getByText('tabs')).toBeTruthy();
    expect(screen.queryByText('workout')).toBeNull();
  });

  it('lead to customizing the summary and back to it', async () => {
    await setUp(true);
    await act(async () => router.push('/workout/session'));
    await act(async () => router.push('/workout/customize'));
    expect(screen.getByText('customize')).toBeTruthy();
    await act(async () => router.back());
    expect(screen.getByText('workout')).toBeTruthy();
  });

  it('lead from removing a workout straight back to the history', async () => {
    await setUp(true);
    await act(async () => router.push('/history'));
    await act(async () => router.push({ pathname: '/history/[id]', params: { id: 'some' } }));
    expect(screen.getByText('details')).toBeTruthy();
    await act(async () => router.push('/history/edit?id=some-workout'));
    await act(async () => router.push('/history/remove'));
    expect(screen.getByText('remove')).toBeTruthy();
    await act(async () => router.dismissTo('/history'));
    expect(screen.getByText('history')).toBeTruthy();
    expect(screen.queryByText('details')).toBeNull();
    expect(screen.queryByText('edit')).toBeNull();
  });

  it.each([
    ['/history/records', 'records'],
    ['/history/add-exercise', 'add'],
    [{ pathname: '/exercise/[id]', params: { id: 'some' } }, 'exercise'],
  ] as const)('lead to %j and close it after signing out', async (address, name) => {
    const { change } = await setUp(true);
    await act(async () => router.push(address));
    expect(screen.getByText(name)).toBeTruthy();
    await change(false);
    expect(screen.queryByText(name)).toBeNull();
    expect(screen.getByText('welcome')).toBeTruthy();
  });

  it('close a running workout after signing out', async () => {
    const { change } = await setUp(true);
    await act(async () => router.push('/workout/session'));
    await change(false);
    expect(screen.queryByText('workout')).toBeNull();
    expect(screen.getByText('welcome')).toBeTruthy();
  });

  it('stay closed to somebody who asks for a screen by its address', async () => {
    const { open } = await setUp(false);
    await open();
    expect(screen.queryByText('gallery')).toBeNull();
    expect(screen.getByText('welcome')).toBeTruthy();
  });
});
