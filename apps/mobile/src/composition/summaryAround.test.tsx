import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { CustomizeScreen, SummaryScreen } from '@/features/history';
import { DiscardSheet, MainScreen, WorkoutScreen } from '@/features/workout';
import { MINUTE, setUp, START, started } from '@/features/workout/testing/setUpWorkout';

import { container, hidden, show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
// There is no host tree here that Reanimated could search for the view of an updated component.
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

const isThere = (text: string | RegExp) => screen.queryAllByText(text, hidden).length > 0;

const onKeep = jest.fn();

describe('customizing the summary', () => {
  const titles = () =>
    screen
      .getAllByLabelText(/^Kolejność: /)
      .map(({ props }) => String(props['accessibilityLabel']).replace('Kolejność: ', ''));
  const actOn = (title: string, actionName: string) =>
    fireEvent(screen.getByLabelText(`Kolejność: ${title}`), 'accessibilityAction', {
      nativeEvent: { actionName },
    });

  it('lists the sections; a screen reader moves them', async () => {
    const { setting } = await show(setUp(), <CustomizeScreen />);
    expect(titles()).toHaveLength(7);
    await actOn('Tydzień do tygodnia', 'up');
    expect(titles().slice(3, 5)).toEqual(['Tydzień do tygodnia', 'Nowe rekordy']);
    expect(setting('summary.sections')).toBe('time,volume,sets,week,records,badges,ready');
    await actOn('Czas', 'down');
    expect(titles().slice(0, 2)).toEqual(['Objętość', 'Czas']);
  });

  it('without the module of records its sections are not listed, and keep their place', async () => {
    const { setting } = await show(setUp(), <CustomizeScreen />, { 'modules.records': false });
    expect(titles()).toEqual([
      'Czas',
      'Objętość',
      'Serie',
      'Tydzień do tygodnia',
      '„3 × 12 we wszystkich seriach”',
    ]);
    await actOn('Tydzień do tygodnia', 'up');
    expect(setting('summary.sections')).toBe('time,volume,week,sets,records,badges,ready');
  });

  it('switches a section, and "3 × 12" together with its setting', async () => {
    const { setting } = await show(setUp(), <CustomizeScreen />);
    const switches = () => screen.container.queryAll(({ type }) => type === 'Toggle');
    const toggles = switches();
    await act(async () => toggles[0]?.props['onIsOnChange'](false));
    expect(setting('summary.sections')).toBe('-time,volume,sets,records,week,badges,ready');
    await act(async () => toggles[6]?.props['onIsOnChange'](false));
    expect(setting('summary.repsInfo')).toBe(false);
    expect(switches()[6]?.props['isOn']).toBe(false);
  });
});

describe('a forgotten workout', () => {
  const HOURS = 60 * MINUTE;
  const at = jest.spyOn(container.clock, 'now');
  afterEach(() => at.mockReset().mockImplementation(() => new Date(START)));

  const forgotten = () => {
    const world = started();
    world.advance(20 * MINUTE);
    world.save('45', '12');
    world.advance(15 * HOURS);
    at.mockImplementation(() => new Date(START + 15 * HOURS));
    return world;
  };

  it('is offered to be saved, and ends with its last set', async () => {
    const world = forgotten();
    await show(world, <MainScreen />);
    expect(screen.getByText('Niedokończony trening')).toBeTruthy();
    expect(screen.getByText('wczoraj')).toBeTruthy();
    await tap('Zakończ i zapisz');
    expect(world.session()).toMatchObject({ status: 'finished', duration_s: 20 * 60 });
    expect(isThere('Niedokończony trening')).toBe(false);
  });

  it('may be deleted, after one more question', async () => {
    const world = forgotten();
    await show(
      world,
      <>
        <MainScreen />
        <DiscardSheet />
      </>,
    );
    expect(world.session()?.status).toBe('active');
    expect(screen.getByText(/nie da się cofnąć/)).toBeTruthy();
    const button = screen.getAllByRole('button', { name: 'Usuń trening' }).at(-1);
    if (button) await fireEvent.press(button);
    expect(world.session()?.status).toBe('discarded');
  });

  it('is an ordinary one for six hours', async () => {
    const world = started();
    at.mockImplementation(() => new Date(START + 5.9 * HOURS));
    await show(world, <MainScreen />);
    expect(screen.getByText('Trwa trening')).toBeTruthy();
  });

  it('is noticed while one looks at the screen', async () => {
    jest.useFakeTimers();
    await show(started(), <MainScreen />);
    at.mockImplementation(() => new Date(START + 7 * HOURS));
    await act(async () => void jest.advanceTimersByTime(MINUTE));
    expect(screen.getByText('Niedokończony trening')).toBeTruthy();
    jest.useRealTimers();
  });

  it('is noticed on the return to the app', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    await show(started(), <MainScreen />);
    expect(screen.getByText('Trwa trening')).toBeTruthy();
    at.mockImplementation(() => new Date(START + 7 * HOURS));
    await act(async () => {
      for (const [event, notify] of listen.mock.calls) if (event === 'change') notify('active');
    });
    expect(screen.getByText('Niedokończony trening')).toBeTruthy();
  });
});

it('a workout that ends elsewhere does not leave the set screen behind', async () => {
  const world = started();
  await show(world, <WorkoutScreen />);
  await act(async () => void world.store.discard());
  expect(isThere('Ćwiczenie 1 z 3')).toBe(false);
});

describe('leaving the summary', () => {
  it('"Gotowe" leads out, and so does a workout that is gone', async () => {
    const world = started();
    world.save('45', '12');
    const id = world.store.view()?.id ?? '';
    world.store.finish();
    const onDone = jest.fn();
    await show(world, <SummaryScreen id={id} onDone={onDone} onKeep={onKeep} />);
    expect(onDone).not.toHaveBeenCalled();
    await tap('Gotowe');
    expect(onDone).toHaveBeenCalledTimes(1);
    await screen.unmount();
    await show(world, <SummaryScreen id="gone" onDone={onDone} onKeep={onKeep} />);
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});
