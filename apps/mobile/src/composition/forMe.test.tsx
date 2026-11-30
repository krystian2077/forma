import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ForMeScreen, PlanScreen, ReadyScreen } from '@/features/plan';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
const params = (value: Record<string, string>) =>
  jest.mocked(useLocalSearchParams).mockReturnValue(value);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  params({});
});

const ANSWERS = {
  days: '2',
  minutes: '45',
  goal: 'fitness',
  wanted: 'legs',
  groups: 'cable',
  limits: '',
};
const withoutPlan = () => {
  const world = setUp();
  world.local.remove('plans', 'plan');
  return world;
};
const wait = () => act(async () => new Promise((resolve) => setTimeout(resolve, 5)));

describe('the questions', () => {
  it('are answered already, and any of them may change', async () => {
    const { container } = await show(setUp(), <ForMeScreen />);
    const picker = (index: number) => container.queryAll(({ type }) => type === 'Picker')[index];
    await act(async () => picker(0)?.props.onSelectionChange('5'));
    await act(async () => picker(1)?.props.onSelectionChange('90'));
    await tap('Siła, ciężej, mniej powt.');
    await tap('Pośladki');
    await tap('Gumy');
    await tap('Kolana');
    await tap('Ułóż plan');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/plan/ready',
      params: {
        days: '5',
        minutes: '90',
        goal: 'strength',
        wanted: 'glutes',
        groups: 'barbell,smith,dumbbell,cable,machine,kettlebell',
        limits: 'knees',
      },
    });
  });

  it('two wishes at most: the third one takes the place of the first', async () => {
    await show(setUp(), <ForMeScreen />);
    const chosen = (name: string) =>
      screen.getAllByRole('button', { name })[0]?.props.accessibilityState.selected;
    await tap('Pośladki');
    await tap('Plecy');
    await tap('Nogi');
    expect(['Pośladki', 'Plecy', 'Nogi'].map(chosen)).toEqual([false, true, true]);
    await tap('Plecy');
    expect(['Pośladki', 'Plecy', 'Nogi'].map(chosen)).toEqual([false, false, true]);
  });

  it('are reached from the plan, with one and without', async () => {
    await show(setUp(), <PlanScreen />);
    await tap('Ułóż plan dla mnie, kilka pytań i gotowe');
    expect(router.push).toHaveBeenLastCalledWith('/plan/for-me');
    router.push.mockClear();
    await show(withoutPlan(), <PlanScreen />);
    await tap('Ułóż plan dla mnie');
    expect(router.push).toHaveBeenLastCalledWith('/plan/for-me');
  });
});

describe('the plan that is ready', () => {
  it('shows its days, its sets and why', async () => {
    // On a slow machine a real timer could fire before the first look.
    jest.useFakeTimers({ doNotFake: ['performance'] });
    params(ANSWERS);
    await show(setUp(), <ReadyScreen />);
    expect(screen.getByText('Układam…')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Zacznij ten plan' })).toBeDisabled();
    await act(async () => void jest.advanceTimersByTime(1));
    jest.useRealTimers();
    // The library of the test knows one exercise.
    expect(screen.getByText('Całe ciało A')).toBeTruthy();
    expect(screen.getAllByText('Przysiad')).toHaveLength(2);
    expect(screen.getByLabelText(/^Nogi, \d+ ser/)).toBeTruthy();
    expect(
      screen.getByText(/^2 dni: więcej powtórzeń.*Nogi: \d+ ser.*nie każda partia/),
    ).toBeTruthy();
    expect(screen.queryByText(/Bez ćwiczeń, które/)).toBeNull();
  });

  it('becomes the plan only when one begins it', async () => {
    params(ANSWERS);
    const { plan } = await show(setUp(), <ReadyScreen />);
    await wait();
    expect(plan.store.plan()?.name).toBe('Plan');
    expect(screen.getByText('Obecny plan trafi do archiwum, historia zostaje')).toBeTruthy();
    await tap('Zacznij ten plan');
    expect(router.dismissTo).toHaveBeenCalledWith('/plan');
    expect(plan.store.plan()).toMatchObject({
      name: 'Plan dla mnie',
      days: [
        { name: 'Całe ciało A', weekdays: [1] },
        { name: 'Całe ciało B', weekdays: [4] },
      ],
    });
    expect(plan.store.archived()).toHaveLength(1);
  });

  it('says nothing about an archive to somebody without a plan', async () => {
    params(ANSWERS);
    await show(withoutPlan(), <ReadyScreen />);
    await wait();
    expect(screen.queryByText(/trafi do archiwum/)).toBeNull();
  });

  it('says when nothing can be made out of what there is', async () => {
    params({ ...ANSWERS, groups: '', limits: 'knees' });
    await show(setUp(), <ReadyScreen />);
    await wait();
    expect(screen.getByText(/Sam ciężar ciała.*Bez ćwiczeń, które/)).toBeTruthy();
    const begin = screen.getByRole('button', { name: 'Zacznij ten plan' });
    expect(begin).toBeDisabled();
    await fireEvent.press(begin);
    expect(router.dismissTo).not.toHaveBeenCalled();
  });
});
