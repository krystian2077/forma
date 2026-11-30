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

type Stage = Parameters<typeof AppNavigator>[0]['stage'];

async function setUp(start: boolean | Stage) {
  let setStage: (stage: Stage) => void = () => undefined;
  const first = typeof start === 'string' ? start : start ? 'app' : 'signedOut';
  function Root() {
    const [stage, set] = useState<Stage>(first);
    setStage = set;
    return <AppNavigator stage={stage} />;
  }
  await renderRouter({
    _layout: Root,
    '(tabs)/index': page('tabs'),
    '(auth)/welcome': page('welcome'),
    '(auth)/loading': page('loading'),
    'onboarding/name': page('name'),
    'onboarding/color': page('color'),
    'onboarding/start': page('start'),
    programs: page('programs'),
    'plan/own': page('own'),
    'start/quick': page('quick'),
    'start/workout': page('quick workout'),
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
  const change = (isSignedIn: boolean) =>
    act(async () => setStage(isSignedIn ? 'app' : 'signedOut'));
  const become = (stage: Stage) => act(async () => setStage(stage));
  const open = () => act(async () => router.push('/gallery'));
  return { change, become, open };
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

  it('lead somebody new through the questions and into the app, without a way back', async () => {
    const { become } = await setUp('signedOut');
    await become('loading');
    expect(screen.getByText('loading')).toBeTruthy();
    await become('onboarding');
    expect(screen.getByText('name')).toBeTruthy();
    expect(router.canGoBack()).toBe(false);
    await act(async () => router.push('/onboarding/color'));
    await act(async () => router.push('/onboarding/start'));
    expect(screen.getByText('start')).toBeTruthy();
    await become('app');
    expect(screen.getByText('tabs')).toBeTruthy();
    expect(screen.queryByText('start')).toBeNull();
    expect(router.canGoBack()).toBe(false);
  });

  it.each([
    ['/programs', 'programs'],
    ['/plan/own', 'own'],
    ['/start/quick', 'quick'],
  ] as const)('lead on to %s, with the tabs behind it', async (address, name) => {
    const { become } = await setUp('onboarding');
    await act(async () => router.push('/onboarding/start'));
    await become('app');
    await act(async () => router.push(address));
    expect(screen.getByText(name)).toBeTruthy();
    await act(async () => router.back());
    expect(screen.getByText('tabs')).toBeTruthy();
  });

  it('keep the app closed while the questions last', async () => {
    await setUp('onboarding');
    await act(async () => router.push('/programs'));
    expect(screen.queryByText('programs')).toBeNull();
  });

  it('let somebody who was here before straight in', async () => {
    const { become } = await setUp('loading');
    await become('app');
    expect(screen.getByText('tabs')).toBeTruthy();
    expect(screen.queryByText('loading')).toBeNull();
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
