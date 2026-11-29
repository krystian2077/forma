import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { CustomizeScreen } from '@/features/history';
import { DiscardSheet, FinishSheet, MainScreen, WorkoutScreen } from '@/features/workout';
import { MINUTE, setUp, START, started } from '@/features/workout/testing/setUpWorkout';

import { container, hidden, show, tap } from './testing/showWorkout';
import { WorkoutRoute } from './WorkoutRoute';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
// There is no host tree here that Reanimated could search for the view of an updated component.
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

type World = ReturnType<typeof setUp>;
const WEEK = 7 * 24 * 60 * MINUTE;

const doOne = (world: World, kg: string, reps: string) => {
  world.store.start('day');
  world.save(kg, reps);
  world.save(kg, reps);
  world.advance(47 * MINUTE);
  world.store.finish();
};

/** The second workout of the same training, finished while its screen was open. */
async function finishSecond(first: [string, string], second: [string, string], saved = {}) {
  const world = setUp();
  const view = await show(world, <WorkoutRoute />, saved);
  await act(async () => doOne(world, ...first));
  await view.unmount();
  world.advance(WEEK);
  world.store.start('day');
  world.save(...second);
  world.save(...second);
  world.advance(47 * MINUTE);
  const page = await show(
    world,
    <>
      <WorkoutRoute />
      <FinishSheet />
    </>,
    saved,
  );
  await end();
  return { world, ...page };
}

// The set screen has one as well; the sheet lies above it.
const end = async () => {
  const button = screen.getAllByRole('button', { name: 'Zakończ' }).at(-1);
  if (button) await fireEvent.press(button);
};

const isThere = (text: string | RegExp) => screen.queryAllByText(text, hidden).length > 0;

describe('after a workout', () => {
  it('the summary takes its place', async () => {
    await finishSecond(['45', '10'], ['47,5', '8']);
    expect(screen.getByText('Trening zakończony')).toBeTruthy();
    expect(screen.getByText('Góra · poniedziałek, 7 grudnia')).toBeTruthy();
    expect(screen.getByLabelText('Czas, 0:47')).toBeTruthy();
    expect(screen.getByLabelText('Objętość, 760 kg')).toBeTruthy();
    expect(screen.getByLabelText('Serie, 2')).toBeTruthy();
    expect(screen.getByText('vs 30 listopada')).toBeTruthy();
    expect(screen.getByLabelText('Lat pulldown, +2,5 kg')).toBeTruthy();
    expect(screen.getByText('1 nowy rekord')).toBeTruthy();
    expect(screen.getByLabelText('Lat pulldown, 47,5 kg')).toBeTruthy();
    expect(screen.getByLabelText('Nowa odznaka, Nowy rekord')).toBeTruthy();
  });

  it('a record of repetitions is told with its weight', async () => {
    await finishSecond(['45', '10'], ['45', '11']);
    expect(screen.getByLabelText('Lat pulldown, 11 powt. × 45 kg')).toBeTruthy();
    expect(screen.getByLabelText('Lat pulldown, +1 powt.')).toBeTruthy();
  });

  it('a weaker day is told calmly, and is no record', async () => {
    await finishSecond(['45', '10'], ['45', '9']);
    expect(screen.getByLabelText('Lat pulldown, −1 powt.')).toBeTruthy();
    expect(isThere(/rekord/)).toBe(false);
  });

  it('every set at the top of the plan is worth saying', async () => {
    await finishSecond(['45', '10'], ['45', '12']);
    expect(screen.getByText(/Lat pulldown: 2 × 12 we wszystkich seriach/)).toBeTruthy();
  });

  it('unless one does not want to hear it', async () => {
    await finishSecond(['45', '10'], ['45', '12'], { 'summary.repsInfo': false });
    expect(isThere(/we wszystkich seriach/)).toBe(false);
  });

  it('vibrates once for all the records, and not without any', async () => {
    const record = jest.spyOn(container.haptics, 'record');
    await finishSecond(['45', '10'], ['47,5', '8']);
    expect(record).toHaveBeenCalledTimes(1);
    await screen.unmount();
    record.mockClear();
    await finishSecond(['45', '10'], ['45', '10']);
    expect(record).not.toHaveBeenCalled();
  });

  it('without the module there is no trace of records and badges', async () => {
    const record = jest.spyOn(container.haptics, 'record');
    record.mockClear();
    await finishSecond(['45', '10'], ['47,5', '8'], { 'modules.records': false });
    expect(screen.getByText('Tydzień do tygodnia')).toBeTruthy();
    expect(isThere(/rekord|odznaka/i)).toBe(false);
    expect(record).not.toHaveBeenCalled();
  });

  it('shows only what was chosen, in the chosen order', async () => {
    await finishSecond(['45', '10'], ['47,5', '8'], {
      'summary.sections': 'week,-records,-badges,sets,-time,-volume,ready',
    });
    expect(isThere('Nowa odznaka')).toBe(false);
    expect(isThere('1 nowy rekord')).toBe(false);
    expect(isThere('Czas')).toBe(false);
    const order = screen
      .getAllByText(/^(Serie|Tydzień do tygodnia)$/, hidden)
      .map(({ props }) => props['children']);
    expect(order).toEqual(['Tydzień do tygodnia', 'Serie']);
  });

  it('the first one ever is a beginning', async () => {
    const world = started();
    world.save('45', '12');
    world.advance(52 * MINUTE);
    await show(
      world,
      <>
        <WorkoutRoute />
        <FinishSheet />
      </>,
    );
    await end();
    expect(screen.getByText('Pierwszy trening za Tobą')).toBeTruthy();
    expect(screen.getByText('Góra · 52 min · 1 seria')).toBeTruthy();
    expect(screen.getByLabelText('Pierwsza odznaka, Początek drogi')).toBeTruthy();
    expect(screen.getByText(/punkt startowy/)).toBeTruthy();
    expect(isThere('Dostosuj')).toBe(false);
  });

  it('an empty one has no summary', async () => {
    await show(
      started(),
      <>
        <WorkoutRoute />
        <FinishSheet />
      </>,
    );
    await end();
    expect(isThere(/Trening zakończony|Pierwszy trening/)).toBe(false);
  });
});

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
    const toggles = screen.container.queryAll(({ type }) => type === 'Toggle');
    await act(async () => toggles[0]?.props['onIsOnChange'](false));
    expect(setting('summary.sections')).toBe('-time,volume,sets,records,week,badges,ready');
    await act(async () => toggles[6]?.props['onIsOnChange'](false));
    expect(setting('summary.repsInfo')).toBe(false);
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
