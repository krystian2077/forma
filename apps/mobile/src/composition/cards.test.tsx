import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { CARD_TYPES } from '@/core/presentation/CardDefinition';
import { AddCardSheet, EditCardsScreen } from '@/features/cards';
import { MainScreen } from '@/features/workout';
import { setUp } from '@/features/workout/testing/setUpWorkout';
import pl from '@/platform/i18n/pl.json';

import { CARDS } from './cards/catalog';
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
const onScreen = (screenName: string) =>
  jest.mocked(useLocalSearchParams).mockReturnValue({ screen: screenName });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  onScreen('home');
});

async function show(...args: Parameters<typeof showPage>) {
  const shown = await showPage(...args);
  await act(async () => shown.history.start());
  return shown;
}

const titles = () => screen.queryAllByRole('header').map(({ props }) => String(props.children));

describe('the catalog', () => {
  it('has every card once, with a name and a size', () => {
    expect([...new Set(CARDS.map(({ type }) => type))].sort()).toEqual([...CARD_TYPES].sort());
    expect(CARDS).toHaveLength(CARD_TYPES.length);
    CARDS.forEach(({ type, sizes }) => {
      expect(pl.cards.name[type]).toBeTruthy();
      expect(sizes.length).toBeGreaterThan(0);
    });
  });
});

describe('the main screen', () => {
  it('shows this week and the plan until somebody changes it', async () => {
    await show(setUp(), <MainScreen />);
    expect(titles()).toEqual(expect.arrayContaining(['Ten tydzień', 'Plan']));
    expect(screen.queryByText('Cel tygodnia')).toBeNull();
    await tap('Dostosuj ekran');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/cards/[screen]',
      params: { screen: 'home' },
    });
  });

  it('follows every change, and a small card tells the same in short', async () => {
    const { layouts } = await show(setUp(), <MainScreen />);
    await act(async () => {
      layouts.add('home', 'weekGoal', 'small');
      layouts.resize('home', 'plan', 'small');
      layouts.resize('home', 'thisWeek', 'small');
    });
    expect(screen.getByLabelText(/^Cel tygodnia, 0 z/)).toBeTruthy();
    expect(screen.getByLabelText(/^Ten tydzień, 0 z/)).toBeTruthy();
    await fireEvent.press(await screen.findByRole('button', { name: /^Następny: / }));
    expect(router.push).toHaveBeenLastCalledWith(
      expect.objectContaining({ pathname: '/plan/day/[id]' }),
    );
  });

  it('a card without data takes no place', async () => {
    const { layouts, bodyWeight } = await show(setUp(), <MainScreen />);
    await act(async () => layouts.add('home', 'weight', 'small'));
    expect(screen.queryByText('Waga')).toBeNull();
    await act(async () => bodyWeight.save('2026-11-02', 61_400));
    await fireEvent.press(screen.getByRole('button', { name: /^Waga, 61,4.kg/ }));
    expect(router.push).toHaveBeenLastCalledWith('/me/weight');
    await act(async () => bodyWeight.save('2026-11-01', 60_400));
    expect(screen.getByRole('button', { name: /\+1.kg w 30 dni/ })).toBeTruthy();
  });

  it('a card of a module that is off disappears and keeps its place', async () => {
    const { layouts, modules } = await show(setUp(), <MainScreen />);
    await act(async () => layouts.add('home', 'lastRecord', 'small'));
    await act(async () => modules.setOn('records', false));
    expect(layouts.cards('home').map(({ type }) => type)).toContain('lastRecord');
  });
});

describe('the edit mode', () => {
  it('takes cards away, restores them, and leaves', async () => {
    const { layouts } = await show(setUp(), <EditCardsScreen />);
    const types = () => layouts.cards('home').map(({ type }) => type);
    expect(screen.getByText('Dzisiejszy trening')).toBeTruthy();
    await tap('Usuń kartę: Plan');
    expect(types()).toEqual(['thisWeek']);
    expect(screen.queryByText('najbliższe 3 dni')).toBeNull();
    await tap('Przywróć');
    expect(types()).toEqual(['thisWeek', 'plan']);
    await tap('Gotowe');
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('moves cards with the actions of a screen reader', async () => {
    const { layouts } = await show(setUp(), <EditCardsScreen />);
    const handle = screen.getByLabelText('Kolejność: Plan');
    expect(handle.props.accessibilityActions).toEqual([expect.objectContaining({ name: 'up' })]);
    await fireEvent(handle, 'accessibilityAction', { nativeEvent: { actionName: 'up' } });
    expect(layouts.cards('home').map(({ type }) => type)).toEqual(['plan', 'thisWeek']);
  });

  it('changes the size of a card that has two', async () => {
    const view = await show(setUp(), <EditCardsScreen />);
    const { layouts, container } = view;
    await act(async () => layouts.add('home', 'weekGoal', 'small'));
    const pickers = () => container.queryAll(({ type }) => type === 'Picker');
    expect(pickers()).toHaveLength(2);
    await act(async () => pickers()[0]?.props.onSelectionChange('small'));
    expect(layouts.cards('home')[0]).toMatchObject({ type: 'thisWeek', size: 'small' });
  });

  it('shows also a card that has no data yet, and says so', async () => {
    const { layouts } = await show(setUp(), <EditCardsScreen />);
    await act(async () => layouts.add('home', 'weight', 'small'));
    expect(screen.getByText('pojawi się, gdy będą dane')).toBeTruthy();
    expect(screen.getByText(/^3 z 4/)).toBeTruthy();
    expect(screen.queryByText('Wybierz')).toBeNull();
  });

  it('of the history leads to the choice of exercises', async () => {
    onScreen('history');
    await show(setUp(), <EditCardsScreen />);
    expect(screen.getByText('Kalendarz')).toBeTruthy();
    await tap('Wybierz: Przypięte ćwiczenia');
    expect(router.push).toHaveBeenLastCalledWith('/cards/pinned');
    await tap('Dodaj kartę');
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/cards/add',
      params: { screen: 'history' },
    });
  });
});

describe('the gallery', () => {
  const tile = (name: RegExp) => screen.getByRole('button', { name });

  it('adds a card and takes it away', async () => {
    const { layouts } = await show(setUp(), <AddCardSheet />);
    await fireEvent.press(tile(/^Cel tygodnia/));
    expect(layouts.cards('home').at(-1)).toMatchObject({ type: 'weekGoal', size: 'small' });
    expect(tile(/^Cel tygodnia/).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByText('3 z 4')).toBeTruthy();
    await fireEvent.press(tile(/^Cel tygodnia/));
    expect(layouts.cards('home')).toHaveLength(2);
  });

  it('with four cards only takes away', async () => {
    const { layouts } = await show(setUp(), <AddCardSheet />);
    await fireEvent.press(tile(/^Cel tygodnia/));
    await fireEvent.press(tile(/^Waga/));
    expect(screen.getByText('Masz komplet 4 kart. Usuń jedną, żeby dodać nową.')).toBeTruthy();
    expect(tile(/^Gotowe do treningu/).props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(tile(/^Gotowe do treningu/));
    expect(layouts.cards('home')).toHaveLength(4);
    await fireEvent.press(tile(/^Waga/));
    expect(tile(/^Gotowe do treningu/).props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('a card of a module turns it on, and says so before', async () => {
    const { layouts, modules } = await show(setUp(), <AddCardSheet />, {
      'modules.records': false,
      'modules.supplements': true,
    });
    await fireEvent.press(tile(/^Ostatni rekord.*Włączy też moduł/));
    expect(modules.isActive('records')).toBe(true);
    expect(layouts.cards('home').at(-1)?.type).toBe('lastRecord');
    expect(screen.queryByText(/^Włączy też/)).toBeNull();
  });

  it('recommends what fits the person', async () => {
    const { bodyWeight } = await show(setUp(), <AddCardSheet />);
    await act(async () => {
      bodyWeight.save('2026-11-01', 60_000);
      bodyWeight.save('2026-11-02', 60_000);
    });
    expect(screen.queryByText(/^Polecana/)).toBeNull();
    await act(async () => bodyWeight.save('2026-11-03', 60_000));
    expect(screen.getByText('Polecana: ważysz się regularnie')).toBeTruthy();
  });

  it('shows one category', async () => {
    await show(setUp(), <AddCardSheet />);
    await tap('Ciało');
    expect(screen.queryByRole('button', { name: /^Cel tygodnia/ })).toBeNull();
    expect(tile(/^Waga/)).toBeTruthy();
    await tap('Wszystkie');
    expect(tile(/^Cel tygodnia/)).toBeTruthy();
    await tap('Zamknij');
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});
