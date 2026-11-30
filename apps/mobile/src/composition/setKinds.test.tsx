import { act, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DetailsScreen, HistoryScreen } from '@/features/history';
import { ChooseScreen, WorkoutScreen } from '@/features/workout';
import { setUp, START, started } from '@/features/workout/testing/setUpWorkout';

import { container, field, show, tap, typeKeys } from './testing/showWorkout';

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

const pullUps = () => started([{ key: 'pull-up', setType: 'bodyweight', sets: 2 }]);
const plank = () => started([{ key: 'plank', setType: 'time', sets: 2 }]);

type Shown = Awaited<ReturnType<typeof show>>;
const choose = ({ container: root }: Shown, value: string) =>
  act(async () =>
    root.queryAll(({ type }) => type === 'Picker')[0]?.props.onSelectionChange(value),
  );

describe('a set of the body weight', () => {
  it('says what its kilograms are', async () => {
    const world = pullUps();
    const shown = await show(world, <WorkoutScreen />);
    expect(screen.queryByLabelText('Seria 1, kilogramy')).toBeNull();
    await choose(shown, 'added');
    expect(screen.getByText('+ kg', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Rekord i postęp liczą się z dodatkowym ciężarem')).toBeTruthy();
    await typeKeys('10');
    expect(field('Seria 1, kilogramy')).toBe('+10');
    await tap('Dalej: powtórzenia');
    await typeKeys('8');
    await tap('Zapisz serię');
    expect(screen.getByRole('button', { name: 'Seria 1, +10 × 8' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Jak seria 1: \+10.×.8$/ })).toBeTruthy();
    await choose(shown, 'band');
    expect(screen.getByText('− kg', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Rekord i postęp liczą się z dodatkowym ciężarem')).toBeNull();
    // What is done stays as it was done.
    expect(screen.getByRole('button', { name: 'Seria 1, +10 × 8' })).toBeTruthy();
  });

  it('other exercises have no switch', async () => {
    const shown = await show(plank(), <WorkoutScreen />);
    expect(shown.container.queryAll(({ type }) => type === 'Picker')).toHaveLength(0);
  });
});

describe('a set measured by time', () => {
  it('begins and ends with the same button', async () => {
    const world = plank();
    let now = START;
    jest.spyOn(container.clock, 'now').mockImplementation(() => new Date(now));
    const restEnd = jest.spyOn(container.haptics, 'restEnd');
    await show(world, <WorkoutScreen />);
    await tap('Start');
    expect(screen.queryByLabelText('1')).toBeNull();
    const pass = (seconds: number) =>
      act(async () => {
        now += seconds * 1000;
        world.advance(seconds * 1000);
        jest.advanceTimersByTime(300);
      });
    const seen = (text: string | RegExp) =>
      screen.queryByText(text, { includeHiddenElements: true });
    await pass(20);
    expect(seen('0:20')).toBeTruthy();
    expect(seen('cel 0:30')).toBeTruthy();
    expect(restEnd).not.toHaveBeenCalled();
    await pass(10);
    expect(restEnd).toHaveBeenCalledTimes(1);
    await tap('+15 s');
    expect(seen('cel 0:45')).toBeTruthy();
    await pass(5);
    await tap('Zakończ serię');
    expect(world.storedSets()).toMatchObject([{ duration_s: 35 }]);
    expect(screen.getByRole('button', { name: 'Seria 1, 0:35' })).toBeTruthy();
    expect(seen(/^cel/)).toBeNull();
    jest.mocked(container.clock.now).mockRestore();
  });

  it('can be given up', async () => {
    const world = plank();
    await show(world, <WorkoutScreen />);
    await tap('Start');
    await tap('Anuluj');
    expect(world.storedSets()).toEqual([]);
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();
  });

  it('each side has its own time', async () => {
    const world = started([{ key: 'side', setType: 'time', sets: 1, isUnilateral: true }]);
    await show(world, <WorkoutScreen />);
    await tap('Start');
    world.advance(20_000);
    await tap('Zakończ serię');
    expect(world.storedSets()).toEqual([]);
    expect(field('Seria 1, lewa strona, czas')).toBe('0:20');
    await tap('Start');
    world.advance(25_000);
    await tap('Zakończ serię');
    expect(world.storedSets()).toMatchObject([
      { side: 'left', duration_s: 20 },
      { side: 'right', duration_s: 25 },
    ]);
  });

  it('may be typed instead', async () => {
    const world = plank();
    await show(world, <WorkoutScreen />);
    await typeKeys('130');
    expect(field('Seria 1, czas')).toBe('1:30');
    await tap('Zapisz serię');
    expect(world.storedSets()).toMatchObject([{ duration_s: 90 }]);
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();
  });

  it('a set being corrected is not timed', async () => {
    const world = plank();
    world.type('45');
    world.store.primary();
    await show(world, <WorkoutScreen />);
    await tap('Seria 1, 0:45');
    await act(async () => world.store.clear());
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Zapisz zmiany' })).toBeTruthy();
  });
});

describe('cardio', () => {
  it('asks for the time, then for the distance', async () => {
    const world = started([{ key: 'treadmill', setType: 'cardio', sets: 1 }]);
    await show(world, <WorkoutScreen />);
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
    await typeKeys('2000');
    await tap('Dalej: dystans');
    await typeKeys('2');
    await tap('Zapisz serię');
    expect(world.storedSets()).toMatchObject([{ duration_s: 1200, distance_m: 2000 }]);
  });
});

describe('the past', () => {
  it('tells every kind of set in its own words', async () => {
    const world = started([
      { key: 'pull-up', setType: 'bodyweight', sets: 2 },
      { key: 'plank', setType: 'time', sets: 1 },
      { key: 'treadmill', setType: 'cardio', sets: 1 },
    ]);
    const { store } = world;
    store.kinds.setLoad('added');
    world.save('10', '8');
    store.kinds.setLoad('band');
    world.save('15', '6');
    store.go(1);
    world.type('45');
    store.primary();
    store.go(2);
    world.save('2000', '2,6');
    world.advance(60_000);
    store.finish();
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: world.session()?.id ?? '' });
    await show(world, <DetailsScreen />);
    const said = (name: RegExp) => screen.getByLabelText(name);
    expect(said(/^Seria 1, \+10.kg.×.8$/)).toBeTruthy();
    expect(said(/^Seria 2, −15.kg.×.6$/)).toBeTruthy();
    expect(said(/^Seria 1, 0:45$/)).toBeTruthy();
    expect(said(/^Seria 1, 20:00 · 2,6.km$/)).toBeTruthy();
  });

  it('counts the added weight, and leaves the band out of the records', async () => {
    const world = pullUps();
    world.store.kinds.setLoad('band');
    world.save('40', '20');
    world.store.kinds.setLoad('added');
    world.save('10', '8');
    world.advance(60_000);
    world.store.finish();
    const { history } = await show(world, <HistoryScreen />);
    await act(async () => history.start());
    const { heaviest, points } = history.store.records.of('pull-up');
    expect(heaviest).toMatchObject({ grams: 10_000, reps: 8 });
    expect(points).toHaveLength(1);
  });
});

it('the choice of a workout also leads to one without a plan', async () => {
  await show(setUp(), <ChooseScreen />);
  await tap('Trening bez planu');
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/start/quick');
});
