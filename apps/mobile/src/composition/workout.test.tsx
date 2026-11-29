import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  createMemorySettingsRepository,
  SettingsProvider,
  SettingsStore,
} from '@/features/settings';
import {
  createAgenda,
  FinishSheet,
  MainScreen,
  MenuSheet,
  WorkoutProvider,
  WorkoutScreen,
} from '@/features/workout';
import { START, setUp, started } from '@/features/workout/testing/setUpWorkout';
import { Modules } from '@/modules/contract/Modules';
import { MANIFESTS, RELEASED_STAGES } from '@/modules/registry';
import '@/platform/i18n/i18n';

import type { Container } from './container';
import { ContainerProvider } from './ContainerProvider';
import { ModulesProvider } from './modules';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));

// There is no host tree here that Reanimated could search for the view of an updated component.
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

const silent = () => undefined;
const container: Container = {
  clock: { now: () => new Date(START) },
  errors: { report: silent },
  haptics: {
    press: silent,
    selection: silent,
    setSaved: silent,
    record: silent,
    restEnd: silent,
    workoutEnd: silent,
    error: silent,
  },
};

type World = ReturnType<typeof setUp>;

async function show(world: World, page: ReactNode, saved: Record<string, unknown> = {}) {
  const settings = new SettingsStore(createMemorySettingsRepository(saved));
  const modules = new Modules({
    manifests: MANIFESTS,
    released: RELEASED_STAGES,
    flags: settings,
  });
  const agenda = createAgenda({
    local: world.local,
    repository: world.repository,
    onContent: silent,
  });
  const view = await render(
    <ContainerProvider container={container}>
      <SettingsProvider store={settings}>
        <ModulesProvider modules={modules}>
          <WorkoutProvider services={{ workout: world.store, agenda }}>{page}</WorkoutProvider>
        </ModulesProvider>
      </SettingsProvider>
    </ContainerProvider>,
  );
  const turn = (id: 'quickRepeat', isOn: boolean) => act(async () => modules.setOn(id, isOn));
  return { ...view, turn };
}

const resting = { 'modules.restTimer': true };

// The time is spoken by the ring, so a screen reader does not meet these.
const hidden = { includeHiddenElements: true };

const key = (label: string) => fireEvent(screen.getByLabelText(label), 'pressIn');
const tap = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const typeKeys = async (text: string) => {
  for (const digit of text) await key(digit);
};
const saveSet = async (kg: string, reps: string) => {
  await typeKeys(kg);
  await tap('Dalej: powtórzenia');
  await typeKeys(reps);
  await tap('Zapisz serię');
};
const field = (label: string) => screen.getByLabelText(label).props['accessibilityValue'].text;

describe('the screen of a set', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('begins with empty fields and a button that waits', async () => {
    await show(started(), <WorkoutScreen />);
    expect(field('Seria 1, kilogramy')).toBe('puste');
    expect(field('Seria 1, powtórzenia')).toBe('puste');
    expect(screen.getByText('Ćwiczenie 1 z 3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Zapisz serię' })).toBeDisabled();
  });

  it('answers when the finger lands and saves the set that was typed', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    await key('4');
    expect(field('Seria 1, kilogramy')).toBe('4');
    await typeKeys('5');
    await tap('Dalej: powtórzenia');
    await typeKeys('12');
    await tap('Zapisz serię');
    expect(world.storedSets()).toMatchObject([{ weight_g: 45_000, reps: 12 }]);
  });

  it('a screen reader types without a finger landing', async () => {
    await show(started(), <WorkoutScreen />);
    await fireEvent(screen.getByLabelText('7'), 'accessibilityTap');
    expect(field('Seria 1, kilogramy')).toBe('7');
  });

  it('repeats the previous set only when asked, and not at all without the module', async () => {
    const { turn } = await show(started(), <WorkoutScreen />);
    await saveSet('45', '12');
    expect(field('Seria 2, kilogramy')).toBe('puste');
    await tap('Jak seria 1: 45 × 12');
    expect(field('Seria 2, kilogramy')).toBe('45');
    await turn('quickRepeat', false);
    expect(screen.queryByText(/Jak seria/)).toBeNull();
  });

  it('rests after a set, longer on request, and can be folded', async () => {
    await show(started(), <WorkoutScreen />, { ...resting, 'training.restDefault': 90 });
    await saveSet('45', '12');
    expect(screen.getByText('z 1:30', hidden)).toBeTruthy();
    await tap('+30 s');
    expect(screen.getByText('z 2:00', hidden)).toBeTruthy();
    await tap('Zwiń przerwę');
    expect(screen.queryByText('Pomiń')).toBeNull();
    expect(screen.getByLabelText(/Przerwa, zostało/)).toBeTruthy();
  });

  it('keeps resting while the workout is folded, and stops when it ends', async () => {
    const world = started();
    const first = await show(world, <WorkoutScreen />, resting);
    await saveSet('45', '12');
    await first.unmount();
    await show(world, <WorkoutScreen />, resting);
    expect(screen.getByText('z 6:00', hidden)).toBeTruthy();
    await act(async () => void world.store.finish());
    expect(screen.queryByText('z 6:00', hidden)).toBeNull();
  });

  it('moves on by itself after the last set', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    await saveSet('45', '10');
    expect(world.store.view()?.index).toBe(0);
    await act(async () => void jest.advanceTimersByTime(600));
    expect(world.store.view()?.index).toBe(1);
  });

  it('stays when another set was asked for meanwhile', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    await saveSet('45', '10');
    await tap('Dodaj serię');
    await act(async () => void jest.advanceTimersByTime(600));
    expect(world.store.view()?.index).toBe(0);
  });

  it('leads onward from an exercise that is already done', async () => {
    const world = started();
    world.save('45', '12');
    world.save('45', '10');
    await show(world, <WorkoutScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Dalej: / }));
    expect(world.store.view()?.index).toBe(1);
  });

  it('asks for both sides of an exercise done one side at a time', async () => {
    const world = started();
    world.store.go(1);
    await show(world, <WorkoutScreen />);
    await typeKeys('20');
    await tap('Dalej: powtórzenia');
    await typeKeys('10');
    await tap('Dalej: prawa strona');
    expect(field('Seria 1, prawa strona, kilogramy')).toBe('puste');
    await typeKeys('20');
    await tap('Dalej: powtórzenia');
    await typeKeys('9');
    await tap('Zapisz serię');
    expect(world.storedSets()).toHaveLength(2);
  });

  it('a screen reader goes between exercises', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    const bar = screen.getByRole('adjustable');
    await fireEvent(bar, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(world.store.view()?.index).toBe(1);
  });

  it('corrects and removes a saved set, and takes it back within five seconds', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    await tap('Seria 1, 45 × 12');
    await tap('Usuń serię');
    expect(world.storedSets()).toHaveLength(0);
    await tap('Cofnij');
    expect(world.storedSets()).toHaveLength(1);
    await tap('Seria 1, 45 × 12');
    await tap('Usuń serię');
    await act(async () => void jest.advanceTimersByTime(5000));
    expect(screen.queryByText('Cofnij')).toBeNull();
  });

  it('shows how long the workout takes', async () => {
    await show(started(), <WorkoutScreen />);
    expect(screen.getByText('0:00')).toBeTruthy();
  });
});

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
