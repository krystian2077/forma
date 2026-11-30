import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DetailsScreen, ExerciseScreen, HistoryScreen, SummaryScreen } from '@/features/history';
import { ModuleScreen } from '@/features/preferences';
import { WorkoutScreen } from '@/features/workout';
import { setUpCorrection } from '@/features/workout/testing/setUpCorrection';
import { setUp } from '@/features/workout/testing/setUpWorkout';
import { MonthScreen } from '@/modules/monthSummary/MonthScreen';
import { sessions } from '@/platform/db/schema/training';

import { key, show as showPage, tap, typeKeys } from './testing/showWorkout';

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

const router = { back: jest.fn(), push: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() };
const params = (value: Record<string, string>) =>
  jest.mocked(useLocalSearchParams).mockReturnValue(value);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  params({});
});

async function show(...args: Parameters<typeof showPage>) {
  const shown = await showPage(...args);
  await act(async () => shown.history.start());
  return shown;
}

/** 45 kg × 12, then 50 kg × 12 of the lat pulldown, on one day. */
function twoWorkouts() {
  const world = setUpCorrection();
  world.store.start('day');
  world.save('50', '12');
  world.advance(60_000);
  world.store.finish();
  return world;
}

describe('plates', () => {
  const barbell = () => {
    const world = setUp([{ key: 'bench', shortName: 'Wyciskanie', sets: 3 }]);
    world.store.start('day');
    return world;
  };
  const ON = { 'modules.plates': true };

  it('tell what to put on each side, as one types', async () => {
    const { modules } = await show(barbell(), <WorkoutScreen />, ON);
    expect(screen.getByText('Na stronę: 0 kg')).toBeTruthy();
    await typeKeys('60');
    expect(screen.getByText('Na stronę: 20 kg')).toBeTruthy();
    await key('przecinek');
    await typeKeys('5');
    expect(screen.getByText('Na stronę: 20 kg · najbliżej 60 kg')).toBeTruthy();
    await act(async () => modules.setOn('plates', false));
    expect(screen.queryByText(/^Na stronę/)).toBeNull();
  });

  it('count equal ones, with the bar one has', async () => {
    await show(barbell(), <WorkoutScreen />, { ...ON, 'plates.bar': '15' });
    await typeKeys('115');
    expect(screen.getByText('Na stronę: 50 kg · 2 × 25')).toBeTruthy();
  });

  it('keep the weight of the last set', async () => {
    const world = barbell();
    world.save('40', '10');
    await show(world, <WorkoutScreen />, ON);
    expect(screen.getByText('Na stronę: 10 kg')).toBeTruthy();
  });

  it('are only for a barbell', async () => {
    const world = setUp([{ key: 'pulldown', shortName: 'Lat pulldown', sets: 3 }]);
    world.store.start('day');
    await show(world, <WorkoutScreen />, ON);
    expect(screen.queryByText(/^Na stronę/)).toBeNull();
  });

  it('are off until asked for, and their bar is chosen in the module', async () => {
    params({ id: 'plates' });
    const shown = await show(setUp(), <ModuleScreen />, ON);
    const picker = shown.container.queryAll(({ type }) => type === 'Picker')[0];
    await act(async () => picker?.props.onSelectionChange('15'));
    expect(shown.setting('plates.bar')).toBe('15');
  });
});

describe('the estimated max', () => {
  it('stands among the numbers of an exercise', async () => {
    params({ id: 'pulldown' });
    const { modules } = await show(twoWorkouts(), <ExerciseScreen />);
    expect(screen.queryByText('Szac. maks')).toBeNull();
    await act(async () => modules.setOn('estimatedMax', true));
    expect(screen.getByLabelText('Szac. maks, 70 kg')).toBeTruthy();
  });

  it('by the formula one believes in', async () => {
    params({ id: 'pulldown' });
    await show(twoWorkouts(), <ExerciseScreen />, {
      'modules.estimatedMax': true,
      'estimatedMax.formula': 'brzycki',
    });
    expect(screen.getByLabelText('Szac. maks, 72 kg')).toBeTruthy();
  });

  it('has a card in the history', async () => {
    const { layouts, modules } = await show(twoWorkouts(), <HistoryScreen />);
    await act(async () => {
      modules.setOn('estimatedMax', true);
      layouts.add('history', 'estimatedMax', 'small');
    });
    await fireEvent.press(
      screen.getByRole('button', { name: /^Szacowany maks, 70.kg, Lat pulldown · \+7.kg/ }),
    );
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/exercise/[id]',
      params: { id: 'pulldown' },
    });
  });
});

describe('the note of a workout', () => {
  const ON = { 'modules.workoutNote': true };
  const field = () => screen.getByLabelText('Notatka do treningu');
  const noteIn = ({ db }: ReturnType<typeof setUpCorrection>) =>
    db.select().from(sessions).all()[0]?.note;

  it('is written after the workout, and kept when one stops writing', async () => {
    const world = setUpCorrection();
    const summary = <SummaryScreen id={world.id} onDone={jest.fn()} onKeep={jest.fn()} />;
    const { modules } = await show(world, summary, ON);
    await fireEvent.changeText(field(), ' bolało kolano ');
    expect(noteIn(world)).toBeNull();
    await fireEvent(field(), 'blur');
    expect(noteIn(world)).toBe('bolało kolano');
    await act(async () => modules.setOn('workoutNote', false));
    expect(screen.queryByLabelText('Notatka do treningu')).toBeNull();
    expect(noteIn(world)).toBe('bolało kolano');
  });

  it('is read and corrected in the history', async () => {
    const world = setUpCorrection();
    params({ id: world.id });
    const { history } = await show(world, <></>, ON);
    await act(async () => history.store.repository.keepNote(world.id, 'ciężko'));
    await show(world, <DetailsScreen />, ON);
    expect(field().props.value).toBe('ciężko');
    await fireEvent.changeText(field(), '');
    await fireEvent(field(), 'blur');
    expect(noteIn(world)).toBeNull();
  });

  it('touched without a change writes nothing', async () => {
    const world = setUpCorrection();
    params({ id: world.id });
    await show(world, <DetailsScreen />, ON);
    const before = world.db.select().from(sessions).all()[0]?.version;
    await fireEvent(field(), 'blur');
    expect(world.db.select().from(sessions).all()[0]?.version).toBe(before);
  });

  it('has a card with the latest ones', async () => {
    const world = twoWorkouts();
    const { layouts, history } = await show(world, <HistoryScreen />, ON);
    await act(async () => layouts.add('history', 'notes', 'large'));
    expect(screen.queryByText('Notatki')).toBeNull();
    await act(async () => history.store.repository.keepNote(world.id, 'bolało kolano'));
    await fireEvent.press(screen.getByRole('button', { name: /^bolało kolano, Góra · 30.lis/ }));
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/history/[id]',
      params: { id: world.id },
    });
  });
});

describe('the month', () => {
  const ON = { 'modules.monthSummary': true };

  it('tells its workouts and records, and goes to another one', async () => {
    const { modules } = await show(twoWorkouts(), <MonthScreen />, ON);
    expect(screen.getAllByText('Listopad 2026').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Treningi, 2')).toBeTruthy();
    expect(screen.getByLabelText(/^Objętość, \d+(,\d)? t$/)).toBeTruthy();
    expect(screen.getByText('1 nowy rekord w tym miesiącu.')).toBeTruthy();
    expect(screen.queryByText('Największy progres')).toBeNull();
    await act(async () => modules.setOn('records', false));
    expect(screen.queryByText(/nowy rekord/)).toBeNull();
    await tap('Poprzedni miesiąc');
    expect(screen.getAllByText('Październik 2026').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Treningi, 0')).toBeTruthy();
  });

  it('is reached from the history, and has a card', async () => {
    const { layouts, modules } = await show(twoWorkouts(), <HistoryScreen />, ON);
    await act(async () => layouts.add('history', 'month', 'large'));
    await fireEvent.press(
      screen.getByRole('button', { name: /^Listopad 2026, 2 treningi, \d+ ser/ }),
    );
    expect(router.push).toHaveBeenLastCalledWith('/history/month');
    router.push.mockClear();
    await tap('Miesiąc');
    expect(router.push).toHaveBeenLastCalledWith('/history/month');
    await act(async () => modules.setOn('monthSummary', false));
    expect(screen.queryByRole('button', { name: 'Miesiąc' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Listopad 2026, 2/ })).toBeNull();
  });
});
