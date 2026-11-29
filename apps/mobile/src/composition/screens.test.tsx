import { act, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';

import { EmptyHistoryScreen } from '@/features/history';
import { EmptyPlanScreen } from '@/features/plan';
import { NoPlanScreen } from '@/features/workout';
import '@/platform/i18n/i18n';

import type { Container } from './container';
import { ContainerProvider } from './ContainerProvider';

let mockIsOffline = false;
jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => mockIsOffline }));
jest.mock('expo-crypto', () => ({}));

const silent = () => undefined;

const createFixedContainer = (start: Date) => {
  let now = start;
  const container: Container = {
    clock: { now: () => now },
    errors: { report: silent },
    haptics: {
      press: silent,
      selection: silent,
      setSaved: silent,
      record: silent,
      restEnd: silent,
      workoutEnd: silent,
      error: silent,
    },
  };
  const travelTo = (date: Date) => {
    now = date;
  };
  return { container, travelTo };
};

const renderWith = (container: Container, children: ReactNode) =>
  render(<ContainerProvider container={container}>{children}</ContainerProvider>);

const monday = new Date(2026, 10, 30, 9, 41);

describe('empty states', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('workout shows the date of the clock and the three ways to start', async () => {
    await renderWith(createFixedContainer(monday).container, <NoPlanScreen />);
    expect(screen.getByText('Poniedziałek, 30 listopada')).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.props['accessibilityLabel'])).toEqual([
      'Ułóż plan dla mnie',
      'Wybierz gotowy plan',
      'Pusty trening',
    ]);
  });

  it('the date moves on when the app returns to the foreground after midnight', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    const { container, travelTo } = createFixedContainer(monday);
    await renderWith(container, <NoPlanScreen />);
    travelTo(new Date(2026, 11, 1, 0, 5));
    await act(async () => {
      for (const [event, notify] of listen.mock.calls) if (event === 'change') notify('active');
    });
    expect(screen.getByText('Wtorek, 1 grudnia')).toBeTruthy();
  });

  it('workout says that nothing is lost without a connection', async () => {
    const { container } = createFixedContainer(monday);
    const pill = 'Offline · wszystko zapisuje się na telefonie';
    const view = await renderWith(container, <NoPlanScreen />);
    expect(screen.queryByText(pill)).toBeNull();
    mockIsOffline = true;
    await view.rerender(
      <ContainerProvider container={container}>
        <NoPlanScreen />
      </ContainerProvider>,
    );
    expect(screen.getByText(pill)).toBeTruthy();
    mockIsOffline = false;
  });

  it('plan has no date and no empty workout', async () => {
    await renderWith(createFixedContainer(monday).container, <EmptyPlanScreen />);
    expect(screen.queryByText('Poniedziałek, 30 listopada')).toBeNull();
    expect(screen.queryByText('Pusty trening')).toBeNull();
  });

  it('history invites to the first workout', async () => {
    await renderWith(createFixedContainer(monday).container, <EmptyHistoryScreen />);
    expect(screen.getByRole('header', { name: 'Tu pojawi się Twój progres' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Rozpocznij pierwszy trening' })).toBeTruthy();
  });
});
