import { act, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DayScreen, ItemSheet } from '@/features/plan';
import { WorkoutScreen } from '@/features/workout';
import { setUp, started } from '@/features/workout/testing/setUpWorkout';

import { saveSet, show, tap, typeKeys } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('@/ui/CheckCircle', () => ({ CheckCircle: () => null }));
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});
afterEach(() => {
  jest.useRealTimers();
});

const ON = { 'modules.supersets': true };
const PAIR = [
  { key: 'thrust', shortName: 'Hip thrust', sets: 2, superset: 'A' },
  { key: 'abduction', shortName: 'Odwodzenie', sets: 2, superset: 'A' },
];
const wait = (milliseconds: number) => act(async () => jest.advanceTimersByTime(milliseconds));
const isOn = (name: string) => screen.queryByRole('header', { name }) !== null;

describe('a workout with a superset', () => {
  it('goes to the other exercise by itself, and comes back', async () => {
    const world = started(PAIR);
    await show(world, <WorkoutScreen />, ON);
    expect(screen.getByText('Superseria A · runda 1 z 2')).toBeTruthy();
    await saveSet('60', '12');
    await wait(400);
    expect(isOn('Odwodzenie')).toBe(true);
    expect(screen.getByText('Superseria A · runda 1 z 2')).toBeTruthy();
    await saveSet('40', '15');
    await wait(400);
    expect(isOn('Hip thrust')).toBe(true);
    expect(screen.getByText('Superseria A · runda 2 z 2')).toBeTruthy();
  });

  it('waits for whoever types on', async () => {
    const world = started(PAIR);
    await show(world, <WorkoutScreen />, ON);
    await saveSet('60', '12');
    await typeKeys('5');
    await wait(1000);
    expect(isOn('Hip thrust')).toBe(true);
  });

  it('lists everybody, and goes where one touches', async () => {
    const world = started(PAIR);
    await show(world, <WorkoutScreen />, ON);
    const first = screen.getByRole('button', { name: 'A1, Hip thrust, zrobione serie: 0' });
    expect(first.props.accessibilityState).toMatchObject({ selected: true });
    await tap('A2, Odwodzenie, zrobione serie: 0');
    expect(isOn('Odwodzenie')).toBe(true);
  });

  it('rests after the round and not inside of it', async () => {
    const world = started(PAIR);
    await show(world, <WorkoutScreen />, { ...ON, 'modules.restTimer': true });
    const resting = () => screen.queryByText(/przerwa/i, { includeHiddenElements: true }) !== null;
    await saveSet('60', '12');
    expect(resting()).toBe(false);
    await wait(400);
    await saveSet('40', '15');
    expect(resting()).toBe(true);
  });

  it('counts rounds by those who are still going', () => {
    const [first, second] = PAIR.map((one, index) => ({ ...one, sets: index === 0 ? 4 : 2 }));
    const world = started([first, second].flatMap((one) => (one ? [one] : [])));
    const round = () => world.store.view()?.superset?.round;
    world.store.go(1);
    world.store.skip();
    world.store.go(0);
    expect(round()).toBe(1);
    world.save('60', '12');
    expect(round()).toBe(2);
    world.save('60', '12');
    expect(round()).toBe(3);
  });

  it('an ordinary exercise says its number', async () => {
    await show(started(), <WorkoutScreen />, ON);
    expect(screen.getByText('Ćwiczenie 1 z 3')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^A1/ })).toBeNull();
  });
});

describe('a superset in the plan', () => {
  const params = (value: Record<string, string>) =>
    jest.mocked(useLocalSearchParams).mockReturnValue(value);
  const ITEMS = ['pulldown', 'bench'].map((key) => ({ key, shortName: key, sets: 2 }));

  it('is made in an exercise, and taken apart there', async () => {
    params({ id: 'day-0' });
    const { plan } = await show(setUp(ITEMS), <ItemSheet />, ON);
    await act(async () => void plan.editor.open('day'));
    const marks = () => plan.editor.view()?.items.map(({ superset }) => superset);
    await tap('Superseria z następnym');
    expect(marks()).toEqual(['A', 'A']);
    expect(screen.queryByRole('button', { name: 'Superseria z następnym' })).toBeNull();
    await tap('Rozłącz superserię, A1');
    expect(marks()).toEqual([null, null]);
  });

  it('is seen in the day, and comes apart when something gets between', async () => {
    params({ id: 'day' });
    const { plan } = await show(setUp(ITEMS), <DayScreen />, ON);
    await act(async () => plan.editor.join('day-0'));
    expect(screen.getByRole('button', { name: /, A2 · / })).toBeTruthy();
    await act(async () => void plan.editor.add('squat'));
    await act(async () => plan.editor.move(2, 1));
    expect(plan.editor.view()?.items.map(({ superset }) => superset)).toEqual([null, null, null]);
  });

  it('comes apart when one of two is removed', async () => {
    params({ id: 'day' });
    const { plan } = await show(setUp(ITEMS), <DayScreen />, ON);
    await act(async () => plan.editor.join('day-0'));
    await act(async () => plan.editor.removeItem('day-1'));
    expect(plan.editor.view()?.items[0]?.superset).toBeNull();
  });

  it('without the module there is no trace of it, but it stays', async () => {
    params({ id: 'day' });
    const { plan } = await show(setUp(ITEMS), <DayScreen />);
    await act(async () => plan.editor.join('day-0'));
    expect(screen.queryByRole('button', { name: /A1 · / })).toBeNull();
    expect(plan.editor.view()?.items[0]?.superset).toBe('A');
    params({ id: 'day-0' });
    const second = await show(setUp(ITEMS), <ItemSheet />);
    await act(async () => void second.plan.editor.open('day'));
    expect(screen.queryByRole('button', { name: 'Superseria z następnym' })).toBeNull();
  });
});
