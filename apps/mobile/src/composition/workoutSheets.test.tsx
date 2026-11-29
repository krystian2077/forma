import { contentItems } from '@/platform/db/schema/content';
import { act, screen } from '@testing-library/react-native';

import { ChooseScreen, FinishSheet, MainScreen, MenuSheet, SwapSheet } from '@/features/workout';
import { setUp, started } from '@/features/workout/testing/setUpWorkout';
import { hidden, show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));

// There is no host tree here that Reanimated could search for the view of an updated component.
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

describe('the menu and the end', () => {
  it('skips an exercise and takes it up again', async () => {
    const world = started();
    await show(world, <MenuSheet />);
    await tap('Pomiń ćwiczenie');
    expect(world.store.view()?.index).toBe(1);
    await act(async () => world.store.go(0));
    await tap('Wróć do ćwiczenia');
    expect(world.store.view()?.exercise.isSkipped).toBe(false);
  });

  it('swaps the exercise for a substitute', async () => {
    const world = started();
    await show(world, <SwapSheet />);
    await tap('Przysiad, cable');
    expect(world.store.view()?.exercise.exerciseId).toBe('squat');
  });

  it('chooses another workout', async () => {
    const world = setUp();
    await show(world, <ChooseScreen />);
    await tap('poniedziałek, Góra, 3 ćwiczenia · 4 serie, Dziś wg planu');
    expect(world.store.view()?.name).toBe('Góra');
  });

  it('drops an empty workout, saying so before', async () => {
    const world = started();
    await show(world, <FinishSheet />);
    expect(screen.getByText(/nie trafi do historii/)).toBeTruthy();
    await tap('Zakończ');
    expect(world.session()?.status).toBe('discarded');
  });

  it('keeps a workout with a set', async () => {
    const world = started();
    world.save('45', '12');
    await show(world, <FinishSheet />);
    await tap('Zakończ');
    expect(world.session()?.status).toBe('finished');
  });
});

describe('the main screen', () => {
  it('shows the workout of today and starts it', async () => {
    const world = setUp();
    await show(world, <MainScreen />);
    expect(screen.getByText('3 ćwiczenia · 4 serie')).toBeTruthy();
    await tap('Rozpocznij trening');
    expect(world.store.view()?.name).toBe('Góra');
    expect(screen.getByText('Trwa trening')).toBeTruthy();
  });

  it('says how many exercises did not fit, whatever is cut', async () => {
    const keys = ['a', 'b', 'c', 'd', 'e'];
    await show(setUp(keys.map((key) => ({ key, shortName: key }))), <MainScreen />);
    expect(screen.getAllByText('a, b, c').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+2').length).toBeGreaterThan(0);
  });

  it('before the names of the exercises arrive shows none, instead of dashes', async () => {
    const world = setUp();
    world.db.delete(contentItems).run();
    await show(world, <MainScreen />);
    expect(screen.getByText('3 ćwiczenia · 4 serie')).toBeTruthy();
    expect(screen.queryAllByText(/–/, hidden)).toEqual([]);
    expect(screen.queryAllByText(/^\+/, hidden)).toEqual([]);
  });

  it('two exercises may have the same name', async () => {
    const same = ['a', 'b', 'c'].map((key) => ({ key, shortName: 'Wiosłowanie' }));
    await show(setUp(same), <MainScreen />);
    expect(screen.getAllByText('Wiosłowanie', hidden)).toHaveLength(2);
  });

  it('counts the week and does not offer a workout that is done', async () => {
    const world = started();
    world.save('45', '12');
    world.store.finish();
    await show(world, <MainScreen />);
    expect(screen.getByText('1 z 2')).toBeTruthy();
    expect(screen.getByText('Zrobione dziś')).toBeTruthy();
    expect(screen.queryByText('Rozpocznij trening')).toBeNull();
  });
});
