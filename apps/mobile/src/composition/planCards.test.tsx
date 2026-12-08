import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AddCardSheet, SectionsScreen } from '@/features/cards';
import { HistoryScreen } from '@/features/history';
import { PlanScreen } from '@/features/plan';
import { MainScreen } from '@/features/workout';
import { setUpCorrection } from '@/features/workout/testing/setUpCorrection';
import { setUp, START } from '@/features/workout/testing/setUpWorkout';
import { BalanceScreen } from '@/modules/balance/BalanceScreen';

import { container as root, exerciseId, show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), navigate: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

const ITEMS = [
  { key: 'pulldown', shortName: 'Lat pulldown', sets: 3 },
  { key: exerciseId, shortName: 'Maszyna', sets: 2, rest: 90 },
];

/** The day is done on Mondays and Wednesdays. The squat trains legs, and is known to the library. */
async function planned(page = <PlanScreen />) {
  const shown = await show(setUp(ITEMS), page);
  await act(async () => void shown.plan.store.add('day', 'squat', { sets: 6 }));
  return shown;
}

type Shown = Awaited<ReturnType<typeof show>>;
const native = ({ container }: Shown, kind: string) =>
  container.queryAll(({ type }) => type === kind);
const choose = (shown: Shown, value: string) =>
  act(async () => native(shown, 'Picker')[0]?.props.onSelectionChange(value));

describe('the sections of the plan', () => {
  it('are the next workout and the balance until somebody changes them', async () => {
    await planned();
    await fireEvent.press(screen.getByRole('button', { name: 'Następny trening, Góra' }));
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/plan/day/[id]',
      params: { id: 'day' },
    });
    expect(screen.getByText('dziś')).toBeTruthy();
    expect(screen.getByLabelText('Nogi, 12 serii, w sam raz')).toBeTruthy();
    expect(screen.getByLabelText('Klatka, brak, nie ćwiczysz')).toBeTruthy();
    expect(screen.getByText(/Poniżej: .*klatka/)).toBeTruthy();
    expect(screen.queryByText('Mapa mięśni')).toBeNull();
  });

  it('the next workout shows three exercises and counts the others', async () => {
    const { plan } = await planned();
    expect(screen.queryByText(/^\+.*ćwicz/)).toBeNull();
    await act(async () => void plan.store.add('day', 'squat', {}));
    expect(screen.getByText(/ćwicz/, { exact: false })).toBeTruthy();
  });

  it('the next workout is the one after today when today is done', async () => {
    const world = setUpCorrection();
    await show(world, <PlanScreen />);
    expect(screen.getByRole('button', { name: /^Następny trening/ })).toBeTruthy();
    expect(screen.queryByText('dziś')).toBeNull();
    expect(screen.getByText('środa')).toBeTruthy();
  });

  it('tell how much was lifted the last time', async () => {
    const world = setUpCorrection();
    const { history } = await show(world, <PlanScreen />);
    await act(async () => history.start());
    expect(screen.getByText(/^45.kg.×.12$/)).toBeTruthy();
  });

  it('a map and the time join when switched on', async () => {
    const { layouts } = await planned();
    await act(async () => {
      layouts.add('plan', 'muscleMap', 'large');
      layouts.add('plan', 'weekTime', 'large');
    });
    expect(screen.getByText('Mapa mięśni')).toBeTruthy();
    expect(screen.getByText('Najmocniej: nogi.')).toBeTruthy();
    expect(screen.getByText('1 h 10 min')).toBeTruthy();
  });

  it('without a plan there are none', async () => {
    const world = setUp(ITEMS);
    world.local.remove('plans', 'plan');
    await show(world, <PlanScreen />);
    expect(screen.queryByText('Bilans planu')).toBeNull();
  });
});

describe('editing the sections', () => {
  const toggles = (shown: Shown) =>
    native(shown, 'Toggle').map(({ props: { label, isOn } }) => `${label} ${isOn}`);

  it('lists what is on first, and switches', async () => {
    const shown = await planned(<SectionsScreen />);
    expect(toggles(shown)).toEqual([
      'Następny trening true',
      'Bilans planu true',
      'Mapa mięśni false',
      'Czas tygodnia false',
      'Postęp planu, tylko przy gotowym planie z określoną długością false',
      'Propozycje false',
    ]);
    expect(screen.getByText('Sekcje pod planem · 2 z 4')).toBeTruthy();
    await act(async () => native(shown, 'Toggle')[0]?.props.onIsOnChange(false));
    expect(toggles(shown)[0]).toBe('Bilans planu true');
    await act(async () => native(shown, 'Toggle')[3]?.props.onIsOnChange(true));
    expect(toggles(shown)[1]).toMatch(/true$/);
  });

  it('a section of a module turns it on', async () => {
    const shown = await planned(<SectionsScreen />);
    expect(shown.modules.isActive('smartPlan')).toBe(false);
    await act(async () => native(shown, 'Toggle')[5]?.props.onIsOnChange(true));
    expect(shown.modules.isActive('smartPlan')).toBe(true);
    expect(toggles(shown)[2]).toBe('Propozycje true');
  });

  it('says when there is no place for more, and restores', async () => {
    const shown = await planned(<SectionsScreen />);
    const { layouts } = shown;
    await act(async () => {
      layouts.add('plan', 'muscleMap', 'large');
      layouts.add('plan', 'weekTime', 'large');
    });
    expect(screen.getByText(/^Masz komplet 4 sekcji/)).toBeTruthy();
    await tap('Przywróć');
    expect(layouts.cards('plan')).toHaveLength(2);
    await tap('Gotowe');
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('moves only what is on', async () => {
    const shown = await planned(<SectionsScreen />);
    const act_ = (label: string, actionName: string) =>
      fireEvent(screen.getByLabelText(`Kolejność: ${label}`), 'accessibilityAction', {
        nativeEvent: { actionName },
      });
    const types = () => shown.layouts.cards('plan').map(({ type }) => type);
    await act_('Bilans planu', 'up');
    expect(types()).toEqual(['planBalance', 'nextWorkout']);
    await act_('Czas tygodnia', 'up');
    expect(types()).toEqual(['planBalance', 'nextWorkout']);
  });

  it('chooses the view the plan begins with', async () => {
    const shown = await planned(<SectionsScreen />);
    await choose(shown, 'week');
    expect(shown.setting('plan.view')).toBe('week');
  });
});

describe('the progress of a plan', () => {
  const DAY = 86_400_000;
  /** A ready-made plan of eight weeks, begun three weeks and two days ago (START is a Monday). */
  const ready = (world: ReturnType<typeof setUp>) =>
    world.local.save('plans', 'plan', {
      created_at: 1,
      name: 'Góra / Dół',
      source: 'program',
      status: 'active',
      length_weeks: 8,
      start_date: '2026-11-07',
    });

  it('is greyed out in the sections, and says why, for a plan of one’s own', async () => {
    const shown = await planned(<SectionsScreen />);
    const toggle = native(shown, 'Toggle').find(({ props }) => /^Postęp planu/.test(props.label));
    expect(toggle?.props.modifiers).toEqual(
      expect.arrayContaining([expect.objectContaining({ disabled: true })]),
    );
    // The texts of a row are spoken by its switch.
    const note = 'tylko przy gotowym planie z określoną długością';
    expect(screen.getByText(note, { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('„tydzień 4 z 8”', { includeHiddenElements: true })).toBeTruthy();
  });

  it('says the week, the workouts and what comes next for a ready-made plan', async () => {
    const world = setUp(ITEMS);
    ready(world);
    jest.spyOn(root.clock, 'now').mockImplementation(() => new Date(START + 2 * DAY));
    const shown = await show(world, <PlanScreen />);
    await act(async () => shown.layouts.add('plan', 'planProgress', 'large'));
    expect(screen.getByText('Tydzień 4')).toBeTruthy();
    expect(screen.getByText('z 8')).toBeTruthy();
    expect(screen.getByText('Góra / Dół · 8 tygodni')).toBeTruthy();
    expect(
      screen.getByText('Od 5. tygodnia druga połowa planu. 0 z 7 treningów zrobione.'),
    ).toBeTruthy();
  });

  it('is not there when the plan has no length', async () => {
    const { layouts } = await planned();
    await act(async () => layouts.add('plan', 'planProgress', 'large'));
    expect(screen.queryByText('Postęp planu')).toBeNull();
  });
});

describe('the week', () => {
  const block = (name: RegExp) => screen.getByLabelText(name);
  const move = (element: ReturnType<typeof block>, actionName: string) =>
    fireEvent(element, 'accessibilityAction', { nativeEvent: { actionName } });

  it('is shown instead of the list', async () => {
    const shown = await planned();
    expect(screen.queryByText('wolne')).toBeNull();
    await choose(shown, 'week');
    expect(screen.getAllByText('wolne')).toHaveLength(5);
    expect(block(/^poniedziałek, Góra, ok\. \d+ min$/)).toBeTruthy();
    await choose(shown, 'list');
    expect(screen.queryByText('wolne')).toBeNull();
  });

  it('opens at once for those who like it', async () => {
    await show(setUp(ITEMS), <PlanScreen />, { 'plan.view': 'week' });
    expect(screen.getAllByText('wolne')).toHaveLength(5);
  });

  it('moves a training to another day, and the plan knows', async () => {
    const { plan } = await show(setUp(ITEMS), <PlanScreen />, { 'plan.view': 'week' });
    const weekdays = () => plan.store.plan()?.days[0]?.weekdays;
    expect(weekdays()).toEqual([1, 3]);
    expect(block(/^poniedziałek/).props.accessibilityActions).toEqual([
      expect.objectContaining({ name: 'later' }),
    ]);
    await move(block(/^poniedziałek/), 'later');
    expect(weekdays()).toEqual([2, 3]);
    await move(block(/^środa/), 'later');
    expect(weekdays()).toEqual([2, 4]);
    await move(block(/^wtorek/), 'earlier');
    expect(weekdays()).toEqual([1, 4]);
  });
});

describe('the balance', () => {
  it('counts the plan, and what was really done', async () => {
    const shown = await planned(<BalanceScreen />);
    expect(screen.getByLabelText('Nogi, 12 serii, w sam raz')).toBeTruthy();
    expect(screen.getByText('Nogi: najwięcej serii')).toBeTruthy();
    expect(screen.getByText(/^\p{L}+: ani jednej serii$/u)).toBeTruthy();
    await choose(shown, 'done');
    expect(screen.getByText('Serie pojawią się po pierwszym treningu.')).toBeTruthy();
  });

  it('without a plan shows only what was done', async () => {
    const world = setUp(ITEMS);
    world.local.remove('plans', 'plan');
    const shown = await show(world, <BalanceScreen />);
    expect(native(shown, 'Picker')).toHaveLength(0);
    expect(screen.getByText(/z ostatnich 7 dni/)).toBeTruthy();
  });

  it('is reached from the history, as long as the module is on', async () => {
    const { modules } = await show(setUpCorrection(), <HistoryScreen />);
    await tap('Bilans');
    expect(router.push).toHaveBeenLastCalledWith('/history/balance');
    await act(async () => modules.setOn('balance', false));
    expect(screen.queryByRole('button', { name: 'Bilans' })).toBeNull();
  });

  it('its card waits for data', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ screen: 'home' });
    await show(setUp(ITEMS), <AddCardSheet />);
    expect(screen.getByRole('button', { name: /^Bilans tygodnia.*gdy będą dane/ })).toBeTruthy();
    const { layouts } = await show(setUp(ITEMS), <MainScreen />);
    await act(async () => layouts.add('home', 'balance', 'small'));
    expect(screen.queryByText('Bilans tygodnia')).toBeNull();
  });
});
