import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DetailsScreen, ExerciseScreen, HistoryScreen } from '@/features/history';
import { AddExerciseSheet, CorrectionScreen, RemoveWorkoutSheet } from '@/features/workout';
import { setUpCorrection } from '@/features/workout/testing/setUpCorrection';
import { setUp } from '@/features/workout/testing/setUpWorkout';
import { sessions } from '@/platform/db/schema/training';
import { RecordsScreen } from '@/modules/records/RecordsScreen';

import { key, show as showPage, tap, typeKeys } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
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

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
});

/** The records are counted in the background, as after the start of the app. */
async function show(...args: Parameters<typeof showPage>) {
  const shown = await showPage(...args);
  await act(async () => shown.history.start());
  return shown;
}

/** Two workouts, so that there is something to compare: 45 kg, then 50 kg. */
function twoWorkouts() {
  const world = setUpCorrection();
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: world.id });
  world.store.start('day');
  world.save('50', '12');
  world.advance(60_000);
  world.store.finish();
  return world;
}

const WORKOUT = 'poniedziałek, 30 listopada'.replace('p', 'P');

describe('Historia', () => {
  it('is an invitation before the first workout', async () => {
    await show(setUp(), <HistoryScreen />);
    expect(screen.getByText('Tu pojawi się Twój progres')).toBeTruthy();
    expect(screen.queryByText('Listopad 2026')).toBeNull();
  });

  it('shows the month, its workouts, and opens them', async () => {
    const world = twoWorkouts();
    await show(world, <HistoryScreen />);
    expect(screen.getByText('Listopad 2026')).toBeTruthy();
    expect(screen.getAllByLabelText(new RegExp(`^Góra, ${WORKOUT}, 0:`))).toHaveLength(2);
    await tap('30 listopada, Góra, Góra');
    // Two workouts of one day: which of them?
    expect(router.push).not.toHaveBeenCalled();
    const choices = screen.getAllByRole('button', { name: /^Góra · \d/ });
    expect(choices).toHaveLength(2);
    const [, second] = choices;
    if (second) await fireEvent.press(second);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/history/[id]',
      params: { id: expect.any(String) },
    });
  });

  it('goes back by months and never into the future', async () => {
    await show(twoWorkouts(), <HistoryScreen />);
    await tap('Następny miesiąc');
    expect(screen.getByText('Listopad 2026')).toBeTruthy();
    await tap('Poprzedni miesiąc');
    expect(screen.getByText('Październik 2026')).toBeTruthy();
    expect(screen.getByText('W tym miesiącu nie ma treningów.')).toBeTruthy();
    await tap('Następny miesiąc');
    expect(screen.getByText('Listopad 2026')).toBeTruthy();
  });

  it('draws the exercise done most often', async () => {
    await show(twoWorkouts(), <HistoryScreen />);
    await act(async () => undefined);
    expect(screen.getByLabelText('Lat pulldown, 50 kg, +5\u00a0kg od 30\u00a0lis')).toBeTruthy();
  });

  it('without the module there is no way to the records', async () => {
    const { turn } = await show(twoWorkouts(), <HistoryScreen />);
    await tap('Rekordy');
    expect(router.push).toHaveBeenCalledWith('/history/records');
    await turn('records', false);
    expect(screen.queryByRole('button', { name: 'Rekordy' })).toBeNull();
  });

  it('follows what happens to the past', async () => {
    const world = twoWorkouts();
    await show(world, <HistoryScreen />);
    await act(async () => world.local.remove('sessions', world.id));
    expect(screen.getAllByLabelText(new RegExp(`^Góra, ${WORKOUT}`))).toHaveLength(1);
  });
});

describe('a workout of the past', () => {
  it('shows its sets and leads to correcting them', async () => {
    await show(twoWorkouts(), <DetailsScreen />);
    expect(screen.getByText('poniedziałek, 30 listopada · 18:00–18:47')).toBeTruthy();
    expect(screen.getByLabelText('Seria 1, 45\u00a0kg\u00a0×\u00a012')).toBeTruthy();
    expect(
      screen.getByLabelText('Seria 1, 20\u00a0kg\u00a0×\u00a010 / 22,5\u00a0kg\u00a0×\u00a09'),
    ).toBeTruthy();
    await tap('Edytuj');
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/history/edit' }),
    );
  });

  it('that is gone leads back', async () => {
    const world = twoWorkouts();
    await show(world, <DetailsScreen />);
    expect(router.back).not.toHaveBeenCalled();
    await act(async () => world.local.remove('sessions', world.id));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('marks the exercise with a record, unless records are off', async () => {
    const world = twoWorkouts();
    const last = world.db.select().from(sessions).all().at(-1)?.id ?? '';
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: last });
    const { turn } = await show(world, <DetailsScreen />);
    expect(screen.getByLabelText('Lat pulldown, Rekord')).toBeTruthy();
    await turn('records', false);
    expect(screen.queryByLabelText('Lat pulldown, Rekord')).toBeNull();
  });
});

describe('correcting', () => {
  it('writes on "Gotowe" and the screens follow', async () => {
    const world = twoWorkouts();
    const { history } = await show(world, <CorrectionScreen />);
    expect(screen.getByText('Popraw trening')).toBeTruthy();
    const [cell] = screen.getAllByLabelText('Seria 1, kilogramy');
    if (cell) await fireEvent.press(cell);
    await typeKeys('60');
    await tap('Gotowe');
    expect(world.alive()).toContain('both 60×12');
    expect(history.store.records.of('pulldown').heaviest?.grams).toBe(60_000);
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Popraw trening')).toBeTruthy();
  });

  it('"Anuluj" writes nothing', async () => {
    const world = twoWorkouts();
    const before = world.alive();
    const { correction } = await show(world, <CorrectionScreen />);
    await tap('Usuń serię: Seria 2');
    await tap('Anuluj');
    expect(world.alive()).toEqual(before);
    expect(correction.view()).toBeNull();
    // Both sides go together.
    expect(screen.getAllByLabelText('Usuń serię: Seria 1')).toHaveLength(2);
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('cannot be saved while a set is half typed', async () => {
    await show(twoWorkouts(), <CorrectionScreen />);
    await tap('Dodaj serię: Lat pulldown');
    await key('5');
    expect(screen.getByRole('button', { name: 'Gotowe' })).toBeDisabled();
    await key('Usuń znak');
    expect(screen.getByRole('button', { name: 'Gotowe' })).toBeEnabled();
    await tap('Wpisane');
    expect(screen.queryByLabelText('Usuń znak')).toBeNull();
  });

  it('changes when it was and how long', async () => {
    const world = twoWorkouts();
    await show(world, <CorrectionScreen />);
    await tap('Dłużej o 5 minut');
    await tap('Dłużej o 5 minut');
    await tap('Krócej o 5 minut');
    expect(screen.getByText('0:52')).toBeTruthy();
    const [picker] = screen.container.queryAll((one) => one.type === 'DatePicker');
    await act(async () => picker?.props['onDateChange'](new Date(2026, 10, 28, 9, 30)));
    await tap('Gotowe');
    expect(world.session()).toMatchObject({ local_date: '2026-11-28', duration_s: 52 * 60 });
  });

  it('opens the sheets, and adds what is chosen there', async () => {
    const world = twoWorkouts();
    const { correction } = await show(
      world,
      <>
        <CorrectionScreen />
        <AddExerciseSheet />
      </>,
    );
    await tap('Dodaj ćwiczenie');
    expect(router.push).toHaveBeenCalledWith('/history/add-exercise');
    await fireEvent.changeText(screen.getByLabelText('Szukaj ćwiczenia'), 'zzzzzz');
    expect(screen.getByText('Nic takiego nie ma. Spróbuj innego słowa.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Szukaj ćwiczenia'), 'przysiad');
    const add = jest.spyOn(correction, 'addExercise');
    await tap('Przysiad, wyciąg');
    expect(add).toHaveBeenCalledWith('squat');
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('orders exercises apart from typing', async () => {
    await show(twoWorkouts(), <CorrectionScreen />);
    await tap('Zmień kolejność: Lat pulldown');
    expect(screen.queryByLabelText('Dodaj ćwiczenie')).toBeNull();
    await tap('Gotowa kolejność');
    expect(screen.getByLabelText('Dodaj ćwiczenie')).toBeTruthy();
  });

  it('throws the whole workout away only after asking', async () => {
    const world = twoWorkouts();
    const { correction } = await show(world, <RemoveWorkoutSheet />);
    correction.open(world.id);
    await tap('Zostaw');
    expect(router.back).toHaveBeenCalledTimes(1);
    await tap('Usuń trening');
    expect(world.alive()).toEqual(['both 50×12']);
    expect(router.dismissTo).toHaveBeenCalledWith('/history');
  });
});

describe('an exercise and the records', () => {
  it('shows what was reached in it', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'pulldown' });
    const world = twoWorkouts();
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'pulldown' });
    const { turn } = await show(world, <ExerciseScreen />);
    await act(async () => undefined);
    expect(screen.getByLabelText('Rekord, 50 kg')).toBeTruthy();
    expect(screen.getByLabelText('Ostatnio, 50\u00a0×\u00a012')).toBeTruthy();
    expect(screen.getByLabelText('Treningi, 2')).toBeTruthy();
    await turn('records', false);
    expect(screen.queryByLabelText('Rekord, 50 kg')).toBeNull();
  });

  it('never done has nothing to show', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'squat' });
    await show(setUp(), <ExerciseScreen />);
    expect(screen.getByText('Jeszcze nie robione.')).toBeTruthy();
  });

  it('lists records and badges', async () => {
    await show(twoWorkouts(), <RecordsScreen />);
    await act(async () => undefined);
    expect(screen.getByLabelText('Lat pulldown, 50\u00a0kg, 30\u00a0lis')).toBeTruthy();
    expect(screen.getByText('Odznaki')).toBeTruthy();
    await tap('Lat pulldown, 50\u00a0kg, 30\u00a0lis');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/exercise/[id]',
      params: { id: 'pulldown' },
    });
  });
});
