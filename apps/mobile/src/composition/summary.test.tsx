import { act, fireEvent, screen } from '@testing-library/react-native';

import { SummaryScreen } from '@/features/history';
import { FinishSheet } from '@/features/workout';
import { addDay } from '@/features/workout/testing/createPlan';
import { MINUTE, setUp, started } from '@/features/workout/testing/setUpWorkout';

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

  const glyphs = () =>
    screen.container
      .queryAll(({ type }) => type === 'SymbolView')
      .map(({ props }) => props['name']);

  it('arrows point where the result went', async () => {
    await finishSecond(['45', '10'], ['47,5', '8']);
    expect(glyphs()).toContain('arrow.up');
    await screen.unmount();
    await finishSecond(['45', '10'], ['45', '9']);
    expect(glyphs()).toContain('arrow.down');
    expect(glyphs()).not.toContain('arrow.up');
  });

  it('says nothing when there is nothing to say', async () => {
    const saved = { 'summary.sections': 'ready,week,-records,-badges' };
    await finishSecond(['45', '10'], ['45', '10'], saved);
    expect(glyphs()).not.toContain('sparkle');
  });

  const finishNow = async (world: World) => {
    await show(
      world,
      <>
        <WorkoutRoute />
        <FinishSheet />
      </>,
    );
    await end();
  };
  const doFirst = async (world: World) => {
    await show(world, <WorkoutRoute />);
    await act(async () => doOne(world, '40', '10'));
    await screen.unmount();
  };

  it('two exercises of the same name are two rows', async () => {
    const same = ['a', 'b'].map((key) => ({ key, shortName: 'Wiosłowanie', sets: 1 }));
    const world = setUp(same);
    const both = (kg: string) => {
      world.store.start('day');
      world.save(kg, '10');
      world.store.go(1);
      world.save(kg, '10');
    };
    both('40');
    world.store.finish();
    world.advance(WEEK);
    both('45');
    await finishNow(world);
    expect(screen.getAllByLabelText('Wiosłowanie, +5 kg')).toHaveLength(2);
    expect(screen.getAllByLabelText('Wiosłowanie, 45 kg')).toHaveLength(2);
  });

  it('does not compare with nothing', async () => {
    const world = setUp([{ key: 'pulldown' }]);
    await doFirst(world);
    world.advance(WEEK);
    addDay(world, 'other', [{ key: 'row' }]);
    world.store.start('other');
    world.save('20', '10');
    await finishNow(world);
    expect(screen.getByText('Trening zakończony')).toBeTruthy();
    expect(isThere('Tydzień do tygodnia')).toBe(false);
    // Tiles alone would look like something is missing.
    expect(screen.getByText(/punkt startowy/)).toBeTruthy();
  });

  it('tells the strongest training for weeks', async () => {
    const world = setUp();
    await doFirst(world);
    world.advance(5 * WEEK);
    world.store.start('day');
    world.save('45', '10');
    world.save('45', '10');
    await finishNow(world);
    expect(screen.getByText(/Najmocniejszy trening „Góra” od 5 tygodni/)).toBeTruthy();
  });

  it('the flash of a record may be turned off', async () => {
    const flashes = () =>
      screen.container.queryAll(({ props }) => props['testID'] === 'shine').length;
    await finishSecond(['45', '10'], ['47,5', '8']);
    expect(flashes()).toBeGreaterThan(0);
    await screen.unmount();
    await finishSecond(['45', '10'], ['47,5', '8'], { 'motion.recordEffect': false });
    expect(flashes()).toBe(0);
  });

  it('"Gotowe" leads out, and so does a workout that is gone', async () => {
    const world = started();
    world.save('45', '12');
    const id = world.store.view()?.id ?? '';
    world.store.finish();
    const onDone = jest.fn();
    await show(world, <SummaryScreen id={id} onDone={onDone} />);
    expect(onDone).not.toHaveBeenCalled();
    await tap('Gotowe');
    expect(onDone).toHaveBeenCalledTimes(1);
    await screen.unmount();
    await show(world, <SummaryScreen id="gone" onDone={onDone} />);
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('also when the workout began after the screen was opened', async () => {
    const world = setUp();
    await show(world, <WorkoutRoute />);
    await act(async () => void world.store.start('day'));
    await act(async () => void world.save('45', '10'));
    await act(async () => void world.store.finish());
    expect(screen.getByText('Pierwszy trening za Tobą')).toBeTruthy();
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
    expect(isThere('Tydzień do tygodnia')).toBe(false);
    expect(screen.getByLabelText('Serie, 1')).toBeTruthy();
  });

  it('the first one is the same whatever was chosen for the others', async () => {
    const world = started();
    world.save('45', '12');
    const off = '-time,-volume,-sets,-records,-week,-badges,-ready';
    await show(
      world,
      <>
        <WorkoutRoute />
        <FinishSheet />
      </>,
      { 'summary.sections': off },
    );
    await end();
    expect(screen.getByLabelText('Serie, 1')).toBeTruthy();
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
