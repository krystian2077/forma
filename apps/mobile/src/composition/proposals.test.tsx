import { act, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { PlanScreen } from '@/features/plan';
import { ProposalsScreen } from '@/features/proposals';
import { setUp, START } from '@/features/workout/testing/setUpWorkout';
import { plans, proposals as table } from '@/platform/db/schema/plan';

import { container, show as showPage, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
const DAY = 86_400_000;
const ON = { 'modules.smartPlan': true };
let now = START;

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ doNotFake: ['performance'] });
  now = START;
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  jest.spyOn(container.clock, 'now').mockImplementation(() => new Date(now));
});
afterEach(() => {
  jest.useRealTimers();
});

const ITEMS = [{ key: 'pulldown', shortName: 'Lat pulldown', sets: 2 }];
type World = ReturnType<typeof setUp>;

function train(world: World, ...sets: readonly (readonly [string, string])[]) {
  world.store.start('day');
  sets.forEach(([kg, reps]) => world.save(kg, reps));
  world.advance(60_000);
  world.store.finish();
}

/** Too young for a review. */
function newPlan() {
  const world = setUp(ITEMS);
  world.db.update(plans).set({ created_at: START }).run();
  return world;
}

/** Two sets of twelve: everything the plan asks for. */
function ready() {
  const world = newPlan();
  train(world, ['45', '12'], ['45', '12']);
  now = START + 60_000;
  return world;
}

/** The same thing every week for five weeks. */
function still() {
  const world = newPlan();
  for (let week = 0; week < 5; week += 1) {
    train(world, ['45', '10'], ['45', '9']);
    world.advance(7 * DAY - 60_000);
  }
  now = START + 29 * DAY;
  return world;
}

async function show(...args: Parameters<typeof showPage>) {
  const shown = await showPage(...args);
  await act(async () => shown.history.start());
  return shown;
}

const item = (shown: Awaited<ReturnType<typeof show>>) =>
  shown.plan.store.plan()?.days[0]?.items[0];

describe('progression', () => {
  const title = 'Przysiad: czas na 47,5 kg';

  it('is proposed, accepted and taken back', async () => {
    const world = ready();
    const shown = await show(world, <ProposalsScreen />, ON);
    expect(screen.getByText(title)).toBeTruthy();
    await tap('Przyjmij');
    expect(screen.queryByText(title)).toBeNull();
    expect(screen.getByText('Przysiad: cel na następny raz zapisany')).toBeTruthy();
    expect(shown.proposals.goal('pulldown')).toBe(47_500);
    expect(world.db.select().from(table).all()).toMatchObject([
      { kind: 'progression', status: 'accepted' },
    ]);
    await tap('Cofnij');
    expect(shown.proposals.goal('pulldown')).toBeNull();
    expect(screen.getByText(title)).toBeTruthy();
  });

  it('the chance to take it back lasts for ten seconds', async () => {
    await show(ready(), <ProposalsScreen />, ON);
    await tap('Przyjmij');
    await act(async () => jest.advanceTimersByTime(9_000));
    expect(screen.getByRole('button', { name: 'Cofnij' })).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(1_500));
    expect(screen.queryByRole('button', { name: 'Cofnij' })).toBeNull();
    expect(screen.getByText('Nic nie proponuję')).toBeTruthy();
  });

  it('put off, it comes back after a week', async () => {
    const shown = await show(ready(), <ProposalsScreen />, ON);
    await tap('Później');
    expect(shown.proposals.goal('pulldown')).toBeNull();
    expect(screen.queryByText(title)).toBeNull();
    now += 6 * DAY;
    await act(async () => shown.proposals.refresh());
    expect(screen.queryByText(title)).toBeNull();
    now += 2 * DAY;
    await act(async () => shown.proposals.refresh());
    expect(screen.getByText(title)).toBeTruthy();
  });

  it('is a goal only until the exercise is done again', async () => {
    const world = ready();
    const shown = await show(world, <ProposalsScreen />, ON);
    await tap('Przyjmij');
    world.advance(DAY);
    await act(async () => train(world, ['47,5', '8'], ['47,5', '8']));
    expect(shown.proposals.goal('pulldown')).toBeNull();
  });

  it('is shown in the plan as a goal, as long as the module is on', async () => {
    const shown = await show(ready(), <PlanScreen />, ON);
    const [first] = shown.proposals.open();
    await act(async () => void (first && shown.proposals.accept(first)));
    expect(screen.getByText('cel 47,5 kg')).toBeTruthy();
    await act(async () => shown.modules.setOn('smartPlan', false));
    expect(screen.queryByText('cel 47,5 kg')).toBeNull();
    expect(screen.getByText(/^45.kg.×.12$/)).toBeTruthy();
  });
});

describe('a plateau', () => {
  it('replaces the exercise, and brings it back', async () => {
    const shown = await show(still(), <ProposalsScreen />, ON);
    expect(screen.getByText('Przysiad stoi od 3 tygodni')).toBeTruthy();
    await tap('Zamień');
    expect(item(shown)).toMatchObject({ exerciseId: 'squat', sets: 2 });
    expect(screen.getByText('Przysiad: zamienione w planie')).toBeTruthy();
    await tap('Cofnij');
    expect(item(shown)).toMatchObject({ exerciseId: 'pulldown', sets: 2, reps: [8, 12] });
  });

  it('needs an exercise that is not in the plan yet', async () => {
    const world = still();
    const shown = await show(world, <ProposalsScreen />, ON);
    expect(shown.proposals.open()).toHaveLength(1);
    await act(async () => void shown.plan.store.add('day', 'squat', {}));
    expect(shown.proposals.open()).toEqual([]);
    expect(screen.getByText('Nic nie proponuję')).toBeTruthy();
  });

  it('left alone, it does not come back', async () => {
    const world = still();
    const shown = await show(world, <ProposalsScreen />, ON);
    await tap('Zostaw');
    now += 8 * DAY - 1;
    world.advance(7 * DAY);
    await act(async () => train(world, ['45', '10'], ['45', '9']));
    await act(async () => shown.proposals.refresh());
    expect(screen.queryByText(/stoi od 3 tygodni/)).toBeNull();
    expect(item(shown)).toMatchObject({ exerciseId: 'pulldown' });
  });
});

describe('a review', () => {
  it('adds sets to what gets the least, and takes them back', async () => {
    const world = setUp(ITEMS);
    world.local.save('plan_items', 'squat-item', {
      created_at: 1,
      plan_day_id: 'day',
      exercise_id: 'squat',
      position: 1,
      set_type: 'weight_reps',
      sets: 2,
      reps_min: 8,
      reps_max: 12,
      rest_s: null,
      unilateral: null,
      warmup_sets: 0,
    });
    const shown = await show(world, <ProposalsScreen />, ON);
    expect(
      screen.getByText(/^Nogi: serii tygodniowo 8, .*Dodać 2 w „Przysiad” \(Góra\)\?$/),
    ).toBeTruthy();
    await tap('Dodaj');
    const sets = () => shown.plan.store.plan()?.days[0]?.items.map((one) => one.sets);
    expect(sets()?.reduce((sum, one) => sum + one, 0)).toBe(6);
    await tap('Cofnij');
    expect(sets()).toEqual([2, 2]);
  });
});

describe('where they are', () => {
  it('a line in the plan, only when there is something, and only with the module', async () => {
    const shown = await show(ready(), <PlanScreen />, ON);
    await act(async () => shown.layouts.add('plan', 'proposals', 'large'));
    await tap('1 propozycja do planu');
    expect(router.push).toHaveBeenLastCalledWith('/plan/proposals');
    await act(async () => shown.modules.setOn('smartPlan', false));
    expect(screen.queryByRole('button', { name: /propozycj/ })).toBeNull();
    await act(async () => shown.modules.setOn('smartPlan', true));
    const [first] = shown.proposals.open();
    await act(async () => void (first && shown.proposals.later(first)));
    expect(screen.queryByRole('button', { name: /propozycj/ })).toBeNull();
  });

  it('come also with time alone', async () => {
    const shown = await show(ready(), <ProposalsScreen />, ON);
    const before = shown.proposals.open();
    expect(shown.proposals.open()).toBe(before);
    await tap('Później');
    expect(shown.proposals.open()).toHaveLength(0);
    now += 8 * DAY;
    expect(shown.proposals.open()).toHaveLength(1);
  });

  it('nothing changes by itself', async () => {
    const world = still();
    const before = JSON.stringify(world.repository.plannedDays());
    const shown = await show(world, <ProposalsScreen />, ON);
    expect(shown.proposals.open()).toHaveLength(1);
    expect(JSON.stringify(world.repository.plannedDays())).toBe(before);
    expect(world.db.select().from(table).all()).toEqual([]);
  });

  it('an answer of a newer version is left alone', async () => {
    const world = ready();
    world.local.save('proposals', 'future', {
      created_at: 1,
      kind: 'deload',
      payload: { week: 1 },
      status: 'accepted',
      resolved_at: 1,
      undo_payload: null,
    });
    const shown = await show(world, <ProposalsScreen />, ON);
    expect(shown.proposals.open()).toHaveLength(1);
  });

  it('accepting what is no longer in the plan changes nothing', async () => {
    const world = still();
    const shown = await show(world, <ProposalsScreen />, ON);
    const [first] = shown.proposals.open();
    await act(async () => world.local.remove('plan_items', 'day-0'));
    expect(first && shown.proposals.accept(first)).toBe(false);
    expect(world.db.select().from(table).all()).toEqual([]);
  });
});
