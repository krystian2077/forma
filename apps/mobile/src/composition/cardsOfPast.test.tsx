import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { HistoryScreen, PinnedScreen } from '@/features/history';
import { MainScreen } from '@/features/workout';
import { setUpCorrection } from '@/features/workout/testing/setUpCorrection';

import { show as showPage, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('@/ui/CheckCircle', () => ({ CheckCircle: () => null }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

async function show(...args: Parameters<typeof showPage>) {
  const shown = await showPage(...args);
  await act(async () => shown.history.start());
  return shown;
}

/** 45 kg, then 50 kg of the lat pulldown. */
function twoWorkouts() {
  const world = setUpCorrection();
  world.store.start('day');
  world.save('50', '12');
  world.advance(60_000);
  world.store.finish();
  return world;
}

describe('cards of the past', () => {
  const add = (types: string[], screenName: 'home' | 'history') =>
    showPage(twoWorkouts(), screenName === 'home' ? <MainScreen /> : <HistoryScreen />).then(
      async (view) => {
        await act(async () => view.history.start());
        await act(async () => types.forEach((type) => view.layouts.add(screenName, type, 'small')));
        return view;
      },
    );

  it('the last record and the last workout open what they tell about', async () => {
    const { modules } = await add(['lastRecord', 'lastWorkout'], 'home');
    await fireEvent.press(
      screen.getByRole('button', { name: /^Ostatni rekord, 50.kg, Lat pulldown · 30.lis/ }),
    );
    expect(router.push).toHaveBeenLastCalledWith('/history/records');
    await fireEvent.press(screen.getByRole('button', { name: /^Ostatni trening, Góra, / }));
    expect(router.push).toHaveBeenLastCalledWith(
      expect.objectContaining({ pathname: '/history/[id]' }),
    );
    await act(async () => modules.setOn('records', false));
    expect(screen.queryByText('Ostatni rekord')).toBeNull();
    expect(screen.getByText('Ostatni trening')).toBeTruthy();
  });

  it('a fifth card from another phone is not shown', async () => {
    const { layouts } = await add(['weekGoal', 'ready', 'lastWorkout'], 'home');
    expect(layouts.cards('home')).toHaveLength(5);
    expect(screen.getByText('Gotowe do treningu')).toBeTruthy();
    expect(screen.queryByText('Ostatni trening')).toBeNull();
    await act(async () => layouts.remove('home', 'ready'));
    expect(screen.getByText('Ostatni trening')).toBeTruthy();
  });

  it('the weight of a month counts from thirty days ago', async () => {
    const { bodyWeight, layouts } = await add([], 'home');
    await act(async () => {
      layouts.add('home', 'weight', 'small');
      bodyWeight.save('2026-10-30', 50_000);
      bodyWeight.save('2026-10-31', 60_000);
      bodyWeight.save('2026-11-30', 61_000);
    });
    expect(screen.getByRole('button', { name: /^Waga, 61.kg, \+1.kg w 30 dni/ })).toBeTruthy();
  });

  it('says which muscles have rested, small and large', async () => {
    const { layouts } = await add(['ready'], 'home');
    expect(screen.getByLabelText('Gotowe do treningu, Wszystko')).toBeTruthy();
    await act(async () => layouts.resize('home', 'ready', 'large'));
    expect(screen.getByText('Wszystko')).toBeTruthy();
  });

  it('the volume counts this week, and shows the last one beside it', async () => {
    await add(['volume'], 'history');
    const card = screen.getByText('Objętość tygodnia').parent;
    expect(card).toBeTruthy();
    expect(screen.getByText('zeszły: 0 serii')).toBeTruthy();
    expect(
      screen.getByRole('image', { name: /^Objętość tygodnia: 0, 0, 0, 0, 0, \d/ }),
    ).toBeTruthy();
  });

  it('regularity needs two weeks', async () => {
    await add(['regularity'], 'history');
    expect(screen.queryByText('Regularność')).toBeNull();
  });

  it('the latest records lead to their exercises', async () => {
    const { modules } = await add(['recentRecords'], 'history');
    await fireEvent.press(screen.getByRole('button', { name: /^Lat pulldown, 50.kg, 30.lis/ }));
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/exercise/[id]',
      params: { id: 'pulldown' },
    });
    await act(async () => modules.setOn('records', false));
    expect(screen.queryByText('Ostatnie rekordy')).toBeNull();
  });

  it('the history without its card has only what always stands there', async () => {
    const { layouts } = await add([], 'history');
    expect(screen.getByLabelText(/^Lat pulldown, 50 kg/)).toBeTruthy();
    await act(async () => layouts.remove('history', 'pinned'));
    expect(screen.queryByLabelText(/^Lat pulldown, 50 kg/)).toBeNull();
    expect(screen.getByText('Listopad 2026')).toBeTruthy();
    await tap('Dostosuj');
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/cards/[screen]',
      params: { screen: 'history' },
    });
  });
});

describe('pinned exercises', () => {
  const row = (name: RegExp) => screen.getByRole('button', { name });

  it('begin with the one done most often', async () => {
    await show(twoWorkouts(), <PinnedScreen />);
    expect(row(/^Lat pulldown, 2 treningi · ostatnio 50 kg/).props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
    expect(screen.getByText('Wybrane 1 z 3')).toBeTruthy();
  });

  it('are kept only when saved', async () => {
    const { layouts, container } = await show(twoWorkouts(), <PinnedScreen />);
    const config = () => layouts.cards('history')[0]?.config;
    const picker = () => container.queryAll(({ type }) => type === 'Picker')[0];
    await act(async () => picker()?.props.onSelectionChange('volume'));
    await tap('Anuluj');
    expect(config()).toEqual({});
    await tap('Gotowe');
    expect(config()).toEqual({ exerciseIds: ['pulldown'], measure: 'volume' });
    expect(router.back).toHaveBeenCalledTimes(2);
  });

  it('cannot be none', async () => {
    const { layouts } = await show(twoWorkouts(), <PinnedScreen />);
    await fireEvent.press(row(/^Lat pulldown/));
    expect(screen.getByRole('button', { name: 'Gotowe' }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
    await tap('Gotowe');
    expect(layouts.cards('history')[0]?.config).toEqual({});
  });

  it('are searched by the name', async () => {
    await show(twoWorkouts(), <PinnedScreen />);
    await fireEvent.changeText(screen.getByLabelText('Szukaj ćwiczenia'), ' PULL ');
    expect(row(/^Lat pulldown/)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Szukaj ćwiczenia'), 'bench');
    expect(screen.queryByRole('button', { name: /^Lat pulldown/ })).toBeNull();
  });

  it('an exercise done once has no line yet', async () => {
    await show(setUpCorrection(), <PinnedScreen />);
    expect(screen.queryByRole('button', { name: /^Lat pulldown/ })).toBeNull();
    const { layouts } = await show(setUpCorrection(), <HistoryScreen />);
    await act(async () =>
      layouts.configure('history', 'pinned', { exerciseIds: ['pulldown'], measure: 'volume' }),
    );
    expect(screen.queryByRole('button', { name: /^Lat pulldown, \d/ })).toBeNull();
  });

  it('show the volume when asked for', async () => {
    const { layouts } = await show(twoWorkouts(), <HistoryScreen />);
    await act(async () =>
      layouts.configure('history', 'pinned', { exerciseIds: ['pulldown'], measure: 'volume' }),
    );
    const column = screen.getByRole('button', { name: /^Lat pulldown, \d+.kg, / });
    expect(column).toBeTruthy();
    await fireEvent.press(column);
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/exercise/[id]',
      params: { id: 'pulldown' },
    });
  });
});
