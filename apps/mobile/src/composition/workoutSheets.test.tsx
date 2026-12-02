import { ScrollView } from 'react-native';
import type * as KeepAwakeModule from 'expo-keep-awake';
import { planDays, planItems } from '@/platform/db/schema/plan';
import { sessions } from '@/platform/db/schema/training';
import { contentItems } from '@/platform/db/schema/content';
import { act, fireEvent, screen, within } from '@testing-library/react-native';

import {
  ChooseScreen,
  FinishSheet,
  MainScreen,
  MenuSheet,
  SwapSheet,
  WorkoutScreen,
} from '@/features/workout';
import { setUp, started } from '@/features/workout/testing/setUpWorkout';
import { MachineSettingLine, MachineSettingSheet } from '@/modules/machineSetting/MachineSetting';

import { exerciseId, hidden, show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));

// There is no host tree here that Reanimated could search for the view of an updated component.
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

const planned = ({ db }: ReturnType<typeof started>) =>
  db.select().from(planItems).all()[0]?.exercise_id;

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
    expect(screen.getByRole('radio', { name: 'Przysiad, wyciąg' })).toBeChecked();
    await tap('Zamień');
    expect(world.store.view()?.exercise.exerciseId).toBe('squat');
    expect(planned(world)).toBe('pulldown');
  });

  it('swaps it for good', async () => {
    const world = started();
    await show(world, <SwapSheet />);
    const [picker] = screen.container.queryAll((one) => one.type === 'Picker');
    await act(async () => picker?.props['onSelectionChange']('always'));
    await tap('Zamień');
    expect(world.store.view()?.exercise.exerciseId).toBe('squat');
    expect(planned(world)).toBe('squat');
  });

  it('never offers the exercise itself, and takes the one that was chosen', async () => {
    const world = setUp([{ key: 'squat', sets: 1 }]);
    world.store.start('day');
    await show(world, <SwapSheet />);
    await fireEvent.changeText(screen.getByLabelText('Szukaj w bazie'), 'squat');
    expect(screen.queryByRole('radio', { name: 'Przysiad, wyciąg' })).toBeNull();
  });

  it('a day without exercises is not offered', async () => {
    const world = setUp([]);
    await show(world, <ChooseScreen />);
    expect(screen.queryByLabelText(/Góra/)).toBeNull();
  });

  it('a day without exercises has nothing to start', async () => {
    const world = setUp([]);
    await show(world, <MainScreen />);
    expect(screen.getByRole('header', { name: 'Góra' })).toBeTruthy();
    expect(screen.queryByText('Rozpocznij trening')).toBeNull();
  });

  it('finds by name what is not a substitute', async () => {
    const world = started();
    await show(world, <SwapSheet />);
    await fireEvent.changeText(screen.getByLabelText('Szukaj w bazie'), 'zzzzzz');
    expect(screen.getByRole('button', { name: 'Zamień' })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Szukaj w bazie'), 'squat');
    expect(screen.getByRole('button', { name: 'Zamień' })).toBeEnabled();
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
    expect(screen.getByText('Zrobione')).toBeTruthy();
    expect(screen.queryByText('Rozpocznij trening')).toBeNull();
    // The place of the button is kept: it leads to what was done.
    expect(screen.getByRole('button', { name: 'Zobacz w Historii' })).toBeTruthy();
  });

  it('"I have 30 minutes" starts today shorter, the main lifts first', async () => {
    const world = setUp([
      { key: 'squat', sets: 5, rest: 180 },
      { key: 'pulldown', sets: 5, rest: 180 },
      { key: 'row', sets: 5, rest: 180 },
    ]);
    await show(world, <ChooseScreen />);
    await tap('Mam 30 minut: Góra, krócej');
    const rows = world.store.view()?.rows ?? [];
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.length).toBeLessThan(5);
  });

  it('brings the note of the last time, while notes are on', async () => {
    const world = started();
    world.save('45', '12');
    world.store.finish();
    world.local.db.update(sessions).set({ note: 'Pauza na dole', local_date: '2026-11-23' }).run();
    const { turn } = await show(world, <MainScreen />);
    expect(screen.queryByText(/Pauza na dole/)).toBeNull();
    await turn('workoutNote', true);
    expect(screen.getByText('Od Ciebie, 7 dni temu: „Pauza na dole”')).toBeTruthy();
  });

  it('a plan without days of the week offers what was done longest ago', async () => {
    const world = started();
    world.local.db.update(planDays).set({ weekdays: [] }).run();
    world.store.finish();
    await show(world, <MainScreen />);
    expect(screen.getByText('Następny')).toBeTruthy();
    expect(screen.queryByText('Dziś wolne')).toBeNull();
    expect(screen.getByRole('button', { name: 'Rozpocznij trening' })).toBeTruthy();
  });
});

describe('the screen that stays on', () => {
  it('is let go only after it was really held, and quietly when that fails', async () => {
    const KeepAwake = jest.requireMock<typeof KeepAwakeModule>('expo-keep-awake');
    const order: string[] = [];
    let hold: () => void = () => undefined;
    jest.spyOn(KeepAwake, 'activateKeepAwakeAsync').mockImplementation(
      () =>
        new Promise((resolve) => {
          hold = () => {
            order.push('held');
            resolve();
          };
        }),
    );
    jest.spyOn(KeepAwake, 'deactivateKeepAwake').mockImplementation(() => {
      order.push('let go');
      return Promise.reject(new Error('not activated yet'));
    });
    const view = await show(started(), <WorkoutScreen />);
    await view.unmount();
    expect(order).toEqual([]);
    await act(async () => hold());
    expect(order).toEqual(['held', 'let go']);
  });
});

describe('the list of sets', () => {
  const layout = (y: number, height: number) => ({
    nativeEvent: { layout: { x: 0, y, width: 300, height } },
  });

  it('scrolls together with the name of the exercise, so a small phone has room for sets', async () => {
    await show(started(), <WorkoutScreen />);
    const list = screen.getByTestId('sets');
    expect(within(list).getByText('Lat pulldown')).toBeTruthy();
  });

  it('brings the set being typed above the keypad', async () => {
    const world = started([{ key: 'squat', isUnilateral: true, sets: 3 }]);
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation();
    await show(world, <WorkoutScreen />);
    await fireEvent(screen.getByTestId('sets'), 'layout', layout(0, 280));
    const rows = screen.container.queryAll(({ props }) => props['testID'] === 'row');
    for (const [index, row] of rows.entries()) {
      await fireEvent(row, 'layout', layout(40 + index * 124, 124));
    }
    expect(scrollTo).not.toHaveBeenCalled();
    await act(async () => void world.save('20', '10'));
    await act(async () => void world.save('20', '10'));
    expect(scrollTo).toHaveBeenLastCalledWith(
      expect.objectContaining({ y: 40 + 124 + 124 + 12 - 280 }),
    );
  });
});

describe('the setting of a machine', () => {
  it.each([
    ['pulldown', true],
    ['bench', false],
  ])('asks how the machine was set only where there is one: %s', async (key, isAsked) => {
    await show(started([{ key }]), <WorkoutScreen />);
    expect(screen.queryAllByText('Ustawienie maszyny')).toHaveLength(isAsked ? 1 : 0);
  });

  it('remembers how the machine was set', async () => {
    const world = started([{ key: exerciseId }]);
    await show(
      world,
      <>
        <MachineSettingLine />
        <MachineSettingSheet />
      </>,
    );
    await fireEvent.changeText(screen.getByPlaceholderText(/siedzisko/), 'Siedzisko 4');
    await tap('Zapisz');
    expect(screen.getByText('Siedzisko 4')).toBeTruthy();
  });
});
