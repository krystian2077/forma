import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DayScreen, ItemSheet, PlanScreen, RemoveDaySheet } from '@/features/plan';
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

describe('the Plan tab', () => {
  it('offers two ways to a plan before there is one', async () => {
    await show(withoutPlan(), <PlanScreen />);
    await tap('Wybierz gotowy plan');
    expect(router.push).toHaveBeenCalledWith('/programs');
    await tap('Ułóż własny');
    expect(router.push).toHaveBeenCalledWith('/plan/own');
  });

  it('lists the days of the week and opens them', async () => {
    await show(planned(), <PlanScreen />);
    expect(screen.getByText('Twój plan · 2 dni · pn, śr')).toBeTruthy();
    await tap('środa, Góra, Przysiad, Przysiad');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/plan/day/[id]', params: { id: 'day' } });
  });

  it('shows a change at once', async () => {
    const { plan } = await show(planned(), <PlanScreen />);
    await act(async () => {
      plan.editor.open('day');
      plan.editor.rename('Plecy');
      plan.editor.toggle(1);
      plan.editor.save();
    });
    expect(screen.getByLabelText(/^środa, Plecy/)).toBeTruthy();
    expect(screen.getByText('Twój plan · 1 dzień · śr')).toBeTruthy();
  });

  it('leads to the archive only when something is there', async () => {
    const world = withProgram();
    const { plan } = await show(world, <PlanScreen />);
    expect(screen.queryByText('Archiwum planów')).toBeNull();
    const [program] = plan.store.programs();
    await act(async () => program && plan.store.use(program));
    await tap('Archiwum planów, 1');
    expect(router.push).toHaveBeenCalledWith('/plan/archive');
  });
});

describe('editing a day', () => {
  it('changes its name and days, and saves both', async () => {
    params({ id: 'day' });
    const { plan } = await show(planned(), <DayScreen />);
    await fireEvent.changeText(screen.getByLabelText('Nazwa'), 'Plecy i barki');
    await tap('środa');
    await tap('piątek');
    expect(plan.store.plan()?.days[0]?.name).toBe('Góra');
    await tap('Zapisz');
    expect(plan.store.plan()?.days[0]).toMatchObject({ name: 'Plecy i barki', weekdays: [1, 5] });
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('cannot be saved without a name', async () => {
    params({ id: 'new' });
    await show(planned(), <DayScreen />);
    expect(screen.getByText('Nowy trening')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
    expect(screen.queryByText('Usuń trening')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Nazwa'), 'Nogi');
    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeEnabled();
  });

  it('a new one may begin with an exercise', async () => {
    params({ id: 'new', exercise: 'pulldown' });
    const { plan } = await show(planned(), <DayScreen />);
    await fireEvent.changeText(screen.getByLabelText('Nazwa'), 'Nogi');
    await tap('Zapisz');
    expect(plan.store.plan()?.days[1]).toMatchObject({
      name: 'Nogi',
      items: [{ exerciseId: 'pulldown' }],
    });
  });

  it('a new one may begin with what was just trained', async () => {
    const world = setUp(ITEMS);
    world.store.startWith('Na szybko', ['pulldown', exerciseId]);
    world.save('40', '10');
    world.save('40', '10');
    const id = world.session()?.id ?? '';
    world.store.finish();
    params({ id: 'new', session: id });
    const { plan } = await show(world, <DayScreen />);
    await tap('piątek');
    await tap('Zapisz');
    expect(plan.store.plan()?.days[1]).toMatchObject({
      name: 'Na szybko',
      weekdays: [5],
      items: [{ exerciseId: 'pulldown', sets: 2, reps: [8, 12] }],
    });
  });

  it('"Anuluj" leaves everything as it was', async () => {
    params({ id: 'day' });
    const { plan } = await show(planned(), <DayScreen />);
    await fireEvent.changeText(screen.getByLabelText('Nazwa'), 'X');
    await tap('Anuluj');
    expect(plan.store.plan()?.days[0]?.name).toBe('Góra');
    expect(plan.editor.view()).toBeNull();
  });

  it('leads to the library, to programs and to one exercise', async () => {
    params({ id: 'day' });
    await show(planned(), <DayScreen />);
    await tap('Ćwiczenie');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/library', params: { mode: 'choose' } });
    await tap('Z gotowego planu');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/programs', params: { mode: 'choose' } });
    await tap('Przysiad, Maszyna · 2 × 8–12 · 1 min 30 s');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/plan/item', params: { id: 'day-1' } });
    await tap('Usuń trening');
    expect(router.push).toHaveBeenCalledWith('/plan/remove');
  });

  it('that is gone leads back', async () => {
    params({ id: 'nothing' });
    await show(planned(), <DayScreen />);
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});

describe('one exercise of a day', () => {
  const open = async () => {
    params({ id: 'day-0' });
    const shown = await show(planned(), <ItemSheet />);
    await act(async () => void shown.plan.editor.open('day'));
    const item = () => shown.plan.editor.item('day-0');
    return { ...shown, item };
  };

  it('changes sets, repetitions and rest', async () => {
    const { item } = await open();
    await tap('Serie: więcej');
    await tap('Powtórzenia od: mniej');
    await tap('Powtórzenia do: więcej');
    await tap('Przerwa: mniej');
    expect(item()).toMatchObject({ sets: 4, reps: [7, 12], restS: 330 });
  });

  it('changes the kind of its sets and both sides', async () => {
    const { item } = await open();
    const [picker] = screen.container.queryAll((one) => one.type === 'Picker');
    await act(async () => picker?.props['onSelectionChange']('reps_only'));
    const [toggle] = screen.container.queryAll((one) => one.type === 'Toggle');
    await act(async () => toggle?.props['onIsOnChange'](true));
    expect(item()).toMatchObject({ setType: 'reps_only', isUnilateral: true });
  });

  it('is replaced or removed', async () => {
    const { item } = await open();
    await tap('Zamień');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/library',
      params: { mode: 'replace', item: 'day-0' },
    });
    await tap('Usuń z treningu');
    expect(item()).toBeNull();
    expect(screen.queryByText('Zamień')).toBeNull();
  });
});

describe('removing a day', () => {
  it('asks first', async () => {
    const { plan } = await show(planned(), <RemoveDaySheet />);
    plan.editor.open('day');
    await tap('Zostaw');
    expect(plan.store.plan()?.days).toHaveLength(1);
    await tap('Usuń trening');
    expect(plan.store.plan()?.days).toHaveLength(0);
    expect(router.dismissTo).toHaveBeenCalledWith('/plan');
  });
});
