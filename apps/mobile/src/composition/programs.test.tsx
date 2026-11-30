import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AddToPlanSheet, ArchiveScreen, ProgramScreen, ProgramsScreen } from '@/features/plan';
import { setUp } from '@/features/workout/testing/setUpWorkout';
import bundled from '@/platform/content/bundled.json';
import { contentItems } from '@/platform/db/schema/content';

import { exerciseId, show, tap } from './testing/showWorkout';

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

const router = {
  back: jest.fn(),
  push: jest.fn(),
  navigate: jest.fn(),
  dismissTo: jest.fn(),
  dismiss: jest.fn(),
};
const params = (value: Record<string, string>) =>
  jest.mocked(useLocalSearchParams).mockReturnValue(value);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  params({});
});

const ITEMS = [
  { key: 'pulldown', shortName: 'Lat pulldown', sets: 3 },
  { key: exerciseId, shortName: 'Maszyna', sets: 2, rest: 90 },
];
const planned = () => setUp(ITEMS);

function withoutPlan() {
  const world = setUp(ITEMS);
  world.local.remove('plans', 'plan');
  return world;
}

/** One ready-made plan whose days hold what the library of the test knows. */
function withProgram(world = planned()) {
  const [first] = bundled.programs;
  const items = [{ exercise: 'squat', sets: 4, reps: [5, 8], rest_s: 120 }];
  const days = [
    { key: 'a', name_pl: 'Dzień A', items },
    { key: 'b', name_pl: 'Dzień B', items: [...items, ...items] },
  ];
  const data = { ...first?.data, name_pl: 'Full Body', days, suggested_weekdays: [1, 2, 4] };
  world.db.insert(contentItems).values({ id: 'program', kind: 'programs', data }).run();
  return world;
}

describe('adding an exercise to the plan', () => {
  it('to the chosen day, with the chosen sets', async () => {
    params({ exercise: 'bench' });
    const { plan } = await show(planned(), <AddToPlanSheet />);
    expect(screen.getByRole('radio', { name: 'Góra, pn, śr' })).toBeChecked();
    await tap('Serie: więcej');
    await tap('Powtórzenia: mniej');
    await tap('Dodaj: Góra (pn, śr)');
    expect(plan.store.plan()?.days[0]?.items.at(-1)).toMatchObject({
      exerciseId: 'bench',
      sets: 4,
      reps: [7, 11],
    });
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('without a plan only a new day is possible', async () => {
    params({ exercise: 'bench' });
    await show(withoutPlan(), <AddToPlanSheet />);
    expect(screen.queryByText('Serie')).toBeNull();
    await tap('Nowy trening');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/plan/day/[id]',
      params: { id: 'new', exercise: 'bench' },
    });
  });
});

describe('ready-made plans', () => {
  it('are listed and opened, in the mode of whoever asks', async () => {
    params({ mode: 'choose' });
    await show(withProgram(), <ProgramsScreen />);
    await tap('3 dni');
    await fireEvent.press(screen.getByRole('button', { name: /^Full Body, 3 dni · początkujący/ }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/programs/[id]',
      params: { id: 'program', mode: 'choose' },
    });
  });

  it('are used as a whole; the plan from before waits in the archive', async () => {
    params({ id: 'program' });
    const { plan } = await show(withProgram(), <ProgramScreen />);
    expect(screen.getByText('Obecny plan trafi do archiwum, historia zostaje')).toBeTruthy();
    await tap('Użyj całego planu');
    expect(plan.store.plan()?.name).toBe('Full Body');
    expect(plan.store.archived().map(({ name }) => name)).toEqual(['Plan']);
    expect(router.dismissTo).toHaveBeenCalledWith('/plan');
  });

  it('say nothing about the archive when there is no plan', async () => {
    params({ id: 'program' });
    await show(withProgram(withoutPlan()), <ProgramScreen />);
    expect(screen.queryByText('Obecny plan trafi do archiwum, historia zostaje')).toBeNull();
  });

  it('give a single day', async () => {
    params({ id: 'program' });
    const { plan } = await show(withProgram(), <ProgramScreen />);
    await tap('Weź dzień: Dzień A');
    expect(plan.store.plan()?.days.map(({ name, weekdays }) => `${name} ${weekdays}`)).toEqual([
      'Góra 1,3',
      'Dzień A 4',
    ]);
    expect(screen.getByRole('button', { name: 'Dodano: Dzień A' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Weź dzień: Dzień B' })).toBeEnabled();
  });

  it('give their exercises to the day that is being edited', async () => {
    params({ id: 'program', mode: 'choose' });
    const { plan } = await show(withProgram(), <ProgramScreen />);
    await act(async () => void plan.editor.open('day'));
    expect(screen.queryByText('Użyj całego planu')).toBeNull();
    await tap('Weź ćwiczenia: Dzień B');
    expect(plan.editor.view()?.items).toHaveLength(4);
    expect(plan.store.plan()?.days).toHaveLength(1);
    expect(router.dismiss).toHaveBeenCalledWith(2);
  });

  it('show the exercises of one day at a time', async () => {
    params({ id: 'program' });
    await show(withProgram(), <ProgramScreen />);
    expect(screen.getAllByText('4\u00a0×\u00a05–8')).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: /^Dzień 2/ }));
    expect(screen.getAllByText('4\u00a0×\u00a05–8')).toHaveLength(2);
  });

  it('a program nobody knows shows nothing to use', async () => {
    params({ id: 'nothing' });
    await show(planned(), <ProgramScreen />);
    expect(screen.queryByText('Użyj całego planu')).toBeNull();
  });
});

describe('the archive', () => {
  it('brings a plan back', async () => {
    const { plan } = await show(withProgram(), <ArchiveScreen />);
    const [program] = plan.store.programs();
    await act(async () => program && plan.store.use(program));
    expect(screen.getByText('1 dzień · do 30 listopada')).toBeTruthy();
    await tap('Przywróć');
    expect(plan.store.plan()?.name).toBe('Plan');
    expect(router.dismissTo).toHaveBeenCalledWith('/plan');
  });
});
