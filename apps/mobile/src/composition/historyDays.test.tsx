import { act, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ExerciseScreen, HistoryScreen } from '@/features/history';
import { setUp } from '@/features/workout/testing/setUpWorkout';
import { RecordsScreen } from '@/modules/records/RecordsScreen';

import { show as showPage } from './testing/showWorkout';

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

describe('what differs from day to day', () => {
  const DAY = 86_400_000;

  /** Pulldown, then squats without weight, then both, on three days in a row. */
  function threeDays() {
    const world = setUp([
      { key: 'pulldown', shortName: 'Lat pulldown', sets: 1 },
      { key: 'push_up', shortName: 'Pompki', setType: 'reps_only', sets: 1 },
    ]);
    const doOne = (kg: string | null, reps: string | null) => {
      world.store.start('day');
      if (kg) world.save(kg, '10');
      world.store.go(1);
      if (reps) {
        world.type(reps);
        world.store.primary();
      }
      world.store.finish();
      world.advance(DAY);
    };
    return { ...world, doOne };
  }
  const day = (name: RegExp) => screen.queryByLabelText(name);

  it('a day of the calendar shows its own workouts', async () => {
    const world = threeDays();
    world.advance(-3 * DAY);
    world.doOne('40', '8');
    world.doOne('42,5', null);
    await show(world, <HistoryScreen />);
    expect(day(/^27 listopada, Góra$/)).toBeTruthy();
    expect(day(/^28 listopada, Góra$/)).toBeTruthy();
    expect(day(/^29 listopada/)).toBeNull();
  });

  it('an exercise without weight is drawn by its repetitions', async () => {
    const world = threeDays();
    world.advance(-3 * DAY);
    world.doOne(null, '8');
    world.doOne(null, '11');
    await show(world, <HistoryScreen />);
    expect(screen.getByLabelText('Pompki, 11 powt., +3\u00a0powt. od 27\u00a0lis')).toBeTruthy();
    expect(screen.queryByLabelText('Co pokazać')).toBeNull();
  });

  it('the latest comes first: times on the screen of an exercise, and records', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'pulldown' });
    const world = threeDays();
    world.advance(-3 * DAY);
    world.doOne('40', null);
    world.doOne('45', '8');
    const { unmount } = await show(world, <ExerciseScreen />);
    const dates = screen.getAllByText(/^2[78].lis$/).map(({ children }) => children[0]);
    expect(dates.slice(-2)).toEqual(['28\u00a0lis', '27\u00a0lis']);
    await unmount();
    world.doOne(null, '9');
    await show(world, <RecordsScreen />);
    const [picker] = screen.root?.queryAll((one) => one.type === 'Picker') ?? [];
    await act(async () => picker?.props['onSelectionChange']('reps'));
    const rows = screen
      .getAllByRole('button')
      .map((one) => String(one.props['accessibilityLabel']))
      .filter((label) => label.includes('lis'));
    expect(rows[0]).toContain('Pompki');
    expect(rows[1]).toContain('Lat pulldown');
  });
});
