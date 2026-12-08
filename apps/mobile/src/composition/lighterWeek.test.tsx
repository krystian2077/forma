import { act, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ProposalsScreen } from '@/features/proposals';
import { MainScreen } from '@/features/workout';
import { setUp, START } from '@/features/workout/testing/setUpWorkout';

import { container, show as showPage, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('@/ui/CheckCircle', () => ({ CheckCircle: () => null }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
const DAY = 86_400_000;
const ON = { 'modules.smartPlan': true };
const TITLE = 'Lżejszy tydzień?';
const LINE = 'Lżejszy tydzień: połowa serii, ten sam ciężar';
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

/** The three exercises the library of the tests knows. */
const ITEMS = [
  { key: 'pulldown', shortName: 'Lat pulldown', sets: 2 },
  { key: 'bench', shortName: 'Wyciskanie', sets: 2 },
  { key: 'squat', shortName: 'Przysiad', sets: 3 },
];

/** Five Mondays with one weight and two repetitions fewer in the last two. START is a Monday. */
function stalled() {
  const world = setUp(ITEMS);
  for (let week = 0; week < 5; week += 1) {
    if (week > 0) world.advance(7 * DAY - 60_000);
    world.store.start('day');
    ITEMS.forEach(({ sets }, index) => {
      world.store.go(index);
      for (let set = 0; set < sets; set += 1) world.save('45', week < 3 ? '10' : '8');
    });
    world.advance(60_000);
    world.store.finish();
  }
  now = START + 28 * DAY + 60 * 60_000;
  return world;
}

async function show(...args: Parameters<typeof showPage>) {
  const shown = await showPage(...args);
  await act(async () => shown.history.start());
  return shown;
}

describe('a lighter week', () => {
  it('is proposed in Propozycje, from Monday, and can be taken back', async () => {
    const world = stalled();
    const shown = await show(world, <ProposalsScreen />, ON);
    expect(screen.getByText(TITLE)).toBeTruthy();
    expect(screen.getByText(/^Od 2 tygodni słabiej w 3 ćwiczeniach/)).toBeTruthy();
    await tap('Od poniedziałku');
    expect(screen.getByText('Lżejszy tydzień od poniedziałku: połowa serii')).toBeTruthy();
    expect(shown.proposals.lighterWeek()?.first.toString()).toBe('2027-01-04');
    await tap('Cofnij');
    expect(shown.proposals.lighterWeek()).toBeNull();
    expect(screen.getByText(TITLE)).toBeTruthy();
  });

  it('halves the sets of the next week, says so in the line, and ends on request', async () => {
    const world = stalled();
    const shown = await show(world, <ProposalsScreen />, ON);
    await tap('Od poniedziałku');
    now = START + 35 * DAY;
    world.advance(35 * DAY);
    await show(world, <MainScreen />, ON);
    expect(screen.getByText(LINE)).toBeTruthy();
    await act(async () => void world.store.start('day'));
    expect(world.rows()).toEqual(['1 active']);
    await act(async () => world.store.discard());
    expect(shown.proposals.isLighterWeek()).toBe(true);
    await tap(`Zakończ: ${LINE}`);
    expect(screen.queryByText(LINE)).toBeNull();
    expect(shown.proposals.open()).toEqual([]);
  });

  it('is not there without the module', async () => {
    const world = stalled();
    const shown = await show(world, <ProposalsScreen />, ON);
    await tap('Od poniedziałku');
    now = START + 35 * DAY;
    await show(world, <MainScreen />, { 'modules.smartPlan': false });
    expect(screen.queryByText(LINE)).toBeNull();
    expect(shown.proposals.isLighterWeek()).toBe(true);
  });
});
