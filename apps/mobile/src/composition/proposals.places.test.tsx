import { act } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ProposalsScreen } from '@/features/proposals';
import { setUp, START } from '@/features/workout/testing/setUpWorkout';
import { plans } from '@/platform/db/schema/plan';

import { addDay } from '@/features/workout/testing/createPlan';
import { container, show as showPage } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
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

async function show(...args: Parameters<typeof showPage>) {
  const shown = await showPage(...args);
  await act(async () => shown.history.start());
  return shown;
}

describe('one exercise on two days', () => {
  it('has a goal for each day, from what was done on that day', async () => {
    const world = newPlan();
    addDay(world, 'other-day', ITEMS);
    world.local.save('plan_items', 'other-day-0', {
      created_at: 1,
      plan_day_id: 'other-day',
      exercise_id: 'pulldown',
      position: 0,
      set_type: 'weight_reps',
      sets: 2,
      reps_min: 3,
      reps_max: 5,
      rest_s: null,
      unilateral: null,
      warmup_sets: 0,
      superset_group: null,
    });
    train(world, ['45', '12'], ['45', '12']);
    world.store.start('other-day');
    world.save('60', '5');
    world.save('60', '5');
    world.advance(60_000);
    world.store.finish();
    now = START + 120_000;
    const shown = await show(world, <ProposalsScreen />, ON);
    const open = shown.proposals.open();
    expect(open.map((one) => ['itemId' in one && one.itemId, 'grams' in one && one.grams])).toEqual(
      [
        ['day-0', 47_500],
        ['other-day-0', 62_500],
      ],
    );
    await act(async () => void open.forEach((one) => shown.proposals.accept(one)));
    expect([shown.proposals.goal('day-0'), shown.proposals.goal('other-day-0')]).toEqual([
      47_500, 62_500,
    ]);
  });

  it('an answer kept by an older version, about the exercise, does not come back', async () => {
    const world = ready();
    const shown = await show(world, <ProposalsScreen />, ON);
    const [card] = shown.proposals.open();
    if (card?.kind !== 'progression') throw new Error('no card');
    const date = card.key.split(':').at(-1);
    await act(async () =>
      shown.proposals.later({ ...card, key: `progression:${card.exerciseId}:${date}` }),
    );
    expect(shown.proposals.open()).toEqual([]);
  });
});
