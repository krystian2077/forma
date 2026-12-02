import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LineSheet, MainScreen, RecoverySheet, WorkoutScreen } from '@/features/workout';
import { setUp, START } from '@/features/workout/testing/setUpWorkout';

import { container, show as showPage, tap } from './testing/showWorkout';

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
const DAY = 86_400_000;
let now = START;

beforeEach(() => {
  jest.clearAllMocks();
  now = START;
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  jest.spyOn(container.clock, 'now').mockImplementation(() => new Date(now));
});

async function show(...args: Parameters<typeof showPage>) {
  const shown = await showPage(...args);
  await act(async () => shown.history.start());
  return shown;
}

/** START is a Monday, and the day of the plan is done on Mondays and Wednesdays. */
function trained(times = 1) {
  const world = setUp();
  for (let index = 0; index < times; index += 1) {
    world.store.start('day');
    world.save(String(40 + index * 5), '10');
    world.advance(60_000);
    world.store.finish();
  }
  return world;
}

describe('coming back after a break', () => {
  it('is one line in the card of today', async () => {
    const world = trained();
    now = START + 21 * DAY;
    await show(world, <MainScreen />);
    expect(screen.getByText('Powrót po przerwie: „Jak ostatnio” o 15% lżej')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Zmień/ }));
    expect(router.push).toHaveBeenLastCalledWith('/workout/recovery');
  });

  it('is not there without a break, nor for those who switched it off', async () => {
    const world = trained();
    now = START + 13 * DAY;
    await show(world, <MainScreen />);
    expect(screen.queryByText(/^Powrót po przerwie/)).toBeNull();
    now = START + 21 * DAY;
    await show(world, <MainScreen />, { 'hints.returnAfterBreak': false });
    expect(screen.queryByText(/^Powrót po przerwie/)).toBeNull();
  });

  it('may be lighter, or not at all', async () => {
    const world = trained();
    now = START + 21 * DAY;
    const { setting } = await show(world, <RecoverySheet />);
    expect(screen.getByRole('button', { name: 'O 15% lżej, ✓' })).toBeTruthy();
    await tap('O 20% lżej');
    expect(setting('hints.recovery')).toBe('2026-11-30:20');
    expect(router.back).toHaveBeenCalledTimes(1);
    await show(world, <MainScreen />, { 'hints.recovery': '2026-11-30:0' });
    expect(screen.getByText('Powrót po przerwie: ciężary jak przed nią')).toBeTruthy();
  });
});

describe('a missed day', () => {
  const question = 'W poniedziałek nie było: Góra. Zrobić to dziś, a resztę przesunąć?';

  it('is asked about in one line, and an answer takes it away', async () => {
    now = START + DAY;
    const { setting } = await show(setUp(), <MainScreen />);
    expect(screen.getByText(question)).toBeTruthy();
    await tap('Zostaw');
    expect(screen.queryByText(question)).toBeNull();
    expect(setting('hints.shift')).toBe('2026-11-30:1:0');
  });

  it('moved, it is the training of today, and the week moves with it', async () => {
    now = START + DAY;
    const { setting } = await show(setUp(), <MainScreen />);
    expect(screen.getByText('Dziś wolne')).toBeTruthy();
    await tap('Przesuń');
    expect(setting('hints.shift')).toBe('2026-11-30:1:1');
    expect(screen.queryByText('Dziś wolne')).toBeNull();
    expect(screen.getByRole('button', { name: 'Rozpocznij trening' })).toBeTruthy();
    expect(screen.getByLabelText('wtorek, dziś')).toBeTruthy();
    expect(screen.getByLabelText('czwartek, przed Tobą')).toBeTruthy();
  });

  it('what has no day any more is named', async () => {
    const world = setUp();
    world.local.save('plan_days', 'late', {
      created_at: 1,
      plan_id: 'plan',
      name: 'Nogi',
      weekdays: [7],
      position: 1,
    });
    now = START + DAY;
    await show(world, <MainScreen />, { 'hints.shift': '2026-11-30:1:1' });
    expect(screen.getByText('W tym tygodniu nie mieści się już: Nogi.')).toBeTruthy();
  });

  it('is not asked about when nothing was missed, or when nobody wants it', async () => {
    const world = trained();
    now = START + DAY;
    await show(world, <MainScreen />);
    expect(screen.queryByText(question)).toBeNull();
    await show(setUp(), <MainScreen />, { 'hints.missedDay': false });
    expect(screen.queryByText(question)).toBeNull();
  });

  it('the next week begins without it', async () => {
    now = START + 8 * DAY;
    await show(setUp(), <MainScreen />, { 'hints.shift': '2026-11-30:1:1' });
    expect(screen.getByText(question)).toBeTruthy();
  });
});

describe('the trend of an exercise', () => {
  it('is there from the third workout, and only when wanted', async () => {
    const world = trained(3);
    world.store.start('day');
    await show(world, <WorkoutScreen />);
    expect(screen.getAllByLabelText(/^\+10.kg · 3 treningi$/).length).toBeGreaterThan(0);
    await show(world, <WorkoutScreen />, { 'hints.exerciseChart': false });
    expect(screen.queryByLabelText(/treningi$/)).toBeNull();
  });

  it('before that there is no line to draw', async () => {
    const world = trained(2);
    world.store.start('day');
    await show(world, <WorkoutScreen />);
    expect(screen.queryByLabelText(/treningi$/)).toBeNull();
  });

  it('never fills a field', async () => {
    const world = trained(4);
    world.store.start('day');
    await show(world, <WorkoutScreen />);
    expect(world.store.view()?.draft?.cells).toEqual({ 'both.kg': '', 'both.reps': '' });
  });
});

describe('the line of the day', () => {
  it('a held line says why it is there, and can be turned off', async () => {
    const world = trained(3);
    await show(world, <MainScreen />);
    // Three workouts today leave a record: the module of records speaks before the last workout.
    await fireEvent(screen.getByLabelText(/^Nowy rekord: /), 'longPress');
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/workout/line',
      params: { kind: 'record' },
    });
    jest.mocked(useLocalSearchParams).mockReturnValue({ kind: 'record' });
    const { setting } = await showPage(world, <LineSheet />);
    expect(screen.getByText('Bo dziś padł rekord.')).toBeTruthy();
    await tap('Nie pokazuj linijki');
    expect(setting('home.line')).toBe(false);
  });
});
