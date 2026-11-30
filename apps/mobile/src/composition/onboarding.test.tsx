import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  ColorScreen,
  LoadingScreen,
  NameScreen,
  OwnPlanSheet,
  PasteScreen,
  QuickScreen,
  QuickWorkoutScreen,
  StartScreen,
} from '@/features/onboarding';
import { SummaryScreen } from '@/features/history';
import { AddToWorkoutSheet } from '@/features/workout';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));
jest.mock('expo-router', () => ({
  useFocusEffect: () => undefined,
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

// Its drawing is animated by properties of a native view, which is not here.
jest.mock('@/ui/CheckCircle', () => ({ CheckCircle: 'CheckCircle' }));

const PROFILE = {
  created_at: 1,
  display_name: 'Ada',
  height_mm: null,
  birth_year: null,
  goal: null,
  weight_unit: 'kg',
  distance_unit: 'km',
  locale: 'pl',
  onboarding_step: 'name',
} as const;

function somebody(name: string = PROFILE.display_name) {
  const world = setUp([
    { key: 'pulldown', shortName: 'Lat pulldown', sets: 1 },
    { key: 'squat', shortName: 'Przysiad', sets: 1 },
  ]);
  world.local.remove('plans', 'plan');
  world.local.save('profile', 'p', { ...PROFILE, display_name: name });
  return world;
}

describe('the first questions', () => {
  it('begin with the name Apple gave', async () => {
    const { person } = await show(somebody(), <NameScreen />);
    expect(screen.getByText('Imię bierzemy z konta Apple. Możesz je zmienić.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Imię'), 'Ewa');
    await tap('Dalej');
    expect(person.view()?.name).toBe('Ewa');
    expect(router.push).toHaveBeenCalledWith('/onboarding/color');
  });

  it('do not insist on a name', async () => {
    const { person } = await show(somebody(''), <NameScreen />);
    expect(screen.getByText('Możesz też zostawić puste.')).toBeTruthy();
    await tap('Dalej');
    expect(person.view()?.name).toBe('');
    expect(router.push).toHaveBeenCalledWith('/onboarding/color');
  });

  it('go on to the color, which changes at once', async () => {
    const { setting } = await show(somebody(), <ColorScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Zielony' }));
    expect(setting('appearance.accent')).toBe('green');
    await tap('Dalej');
    expect(router.push).toHaveBeenCalledWith('/onboarding/start');
  });

  it.each([
    [/^Wpiszę swój plan/, '/plan/own'],
    [/^Wybiorę gotowy plan/, '/programs'],
    [/^Zacznę od razu/, '/start/quick'],
  ])('end with a way: %s', async (name, address) => {
    jest.useFakeTimers();
    const { person } = await show(somebody(), <StartScreen />);
    await fireEvent.press(screen.getByRole('radio', { name }));
    await tap('Dalej');
    expect(person.view()?.onboardingStep).toBe('done');
    // Not before the screens of the app exist.
    expect(router.push).not.toHaveBeenCalled();
    jest.runAllTimers();
    expect(router.push).toHaveBeenCalledWith(address);
    jest.useRealTimers();
  });

  it('or with none', async () => {
    jest.useFakeTimers();
    const { person } = await show(somebody(), <StartScreen />);
    await tap('Rozejrzę się najpierw');
    jest.runAllTimers();
    expect(person.view()?.onboardingStep).toBe('done');
    expect(router.push).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('wait for the first pull', async () => {
    await show(somebody(), <LoadingScreen />);
    expect(screen.getByText('Pobieram Twoje dane…')).toBeTruthy();
  });
});

describe('a plan of one’s own', () => {
  it.each([
    [/^Wklej tekst/, '/plan/paste'],
    [/^Wpiszę ręcznie/, { pathname: '/plan/day/[id]', params: { id: 'new' } }],
  ])('%s', async (name, address) => {
    await show(somebody(), <OwnPlanSheet />);
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith(address);
  });
});

describe('pasting a plan', () => {
  const paste = (text: string) => fireEvent.changeText(screen.getByLabelText('Wklej plan'), text);

  it('recognizes it while it is pasted, and adds it', async () => {
    const { plan } = await show(somebody(), <PasteScreen />);
    expect(screen.getByRole('button', { name: 'Dodaj do planu' })).toBeDisabled();
    await paste('Pn i czw – nogi\nprzysiad 4x6-8 60kg\nhej, powodzenia');
    expect(screen.getByRole('header', { name: 'pn, czw · Nogi' })).toBeTruthy();
    expect(screen.getByText('1 dzień · 1 ćwiczenie')).toBeTruthy();
    await tap('Dodaj do planu (1 dzień)');
    expect(plan.store.plan()?.days).toMatchObject([
      {
        name: 'Nogi',
        weekdays: [1, 4],
        items: [{ exerciseId: 'squat', sets: 4, reps: [6, 8], note: '60 kg' }],
      },
    ]);
    expect(router.dismissTo).toHaveBeenCalledWith('/plan');
  });

  it('makes what the library does not know, once for the whole plan', async () => {
    const { plan, account } = await show(somebody(), <PasteScreen />);
    await paste('Pn\nbelgijskie coś 3x10\nBelgijskie coś 2x8');
    expect(screen.getAllByText(/nowe, dodam do Twojej bazy/)).toHaveLength(2);
    await tap('Dodaj do planu (1 dzień)');
    expect(account.scope.ownExercises.add).toHaveBeenCalledTimes(1);
    expect(account.scope.ownExercises.add).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Belgijskie coś', main: [] }),
    );
    expect(plan.store.plan()?.days[0]?.name).toBe('Trening');
  });

  it('lets the person decide what it is not sure of', async () => {
    const { plan, account } = await show(somebody(), <PasteScreen />);
    await paste('Pn\nprzysiat ze stangom 3x10');
    expect(screen.getByText(/które to ćwiczenie\?/)).toBeTruthy();
    await tap('Inne');
    await tap('Dodaj do planu (1 dzień)');
    expect(account.scope.ownExercises.add).toHaveBeenCalledTimes(1);
    expect(plan.store.plan()?.days).toHaveLength(1);
  });

  it('takes the likeliest one otherwise', async () => {
    const { plan } = await show(somebody(), <PasteScreen />);
    await paste('Pn\nprzysiat ze stangom 3x10');
    await tap('Dodaj do planu (1 dzień)');
    expect(plan.store.plan()?.days[0]?.items).toMatchObject([{ exerciseId: 'squat' }]);
  });

  it('a text without a plan adds nothing', async () => {
    await show(somebody(), <PasteScreen />);
    await paste('Cześć, jak leci?');
    expect(screen.getByRole('button', { name: 'Dodaj do planu' })).toBeDisabled();
  });
});

describe('starting right away', () => {
  it('asks what, where and how long', async () => {
    await show(somebody(), <QuickScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Pośladki i nogi' }));
    const pickers = screen.container.queryAll(({ type }) => type === 'Picker');
    await act(async () => pickers[0]?.props['onSelectionChange']('home'));
    await act(async () => pickers[1]?.props['onSelectionChange']('30'));
    await tap('Pokaż trening');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/start/workout',
      params: { focus: 'legs', place: 'home', time: '30' },
    });
    await tap('Wybiorę ćwiczenia samodzielnie');
    expect(router.push).toHaveBeenCalledWith('/start/workout');
  });

  it('puts a workout together and starts it', async () => {
    params({ focus: 'legs', place: 'gym', time: '45' });
    const world = somebody();
    await show(world, <QuickWorkoutScreen />);
    expect(screen.getByText(/^1 ćwiczenie · ok\./)).toBeTruthy();
    await tap('Zacznij trening');
    expect(world.store.view()).toMatchObject({ name: 'Pośladki i nogi', count: 1 });
    expect(router.dismissTo).toHaveBeenCalledWith('/');
    expect(router.push).toHaveBeenCalledWith('/workout/session');
  });

  it('an empty one waits for its first exercise', async () => {
    const world = somebody();
    const { plan } = await show(world, <QuickWorkoutScreen />);
    expect(screen.getByRole('button', { name: 'Zacznij trening' })).toBeDisabled();
    await tap('Dodaj ćwiczenie');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/library', params: { mode: 'choose' } });
    await act(async () => void plan.editor.add('squat'));
    await tap('Zacznij trening');
    expect(world.store.view()).toMatchObject({ name: 'Trening', count: 1 });
  });

  it('leaves no draft behind', async () => {
    const { plan, unmount } = await show(somebody(), <QuickWorkoutScreen />);
    expect(plan.editor.view()).not.toBeNull();
    await unmount();
    expect(plan.editor.view()).toBeNull();
    expect(plan.store.plan()).toBeNull();
  });
});

describe('one more exercise during a workout', () => {
  it('is found by name', async () => {
    const world = setUp([{ key: 'pulldown', sets: 1 }]);
    world.store.start('day');
    await show(world, <AddToWorkoutSheet />);
    await fireEvent.changeText(screen.getByLabelText('Szukaj w bazie'), 'zzz');
    expect(screen.getByText('Nic takiego nie ma. Spróbuj innego słowa.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Szukaj w bazie'), 'przysiad');
    await tap('Przysiad, wyciąg');
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});

describe('keeping a workout as a day of the plan', () => {
  const done = (isPlanned: boolean) => {
    const world = setUp([{ key: 'pulldown', sets: 1 }]);
    if (isPlanned) world.store.start('day');
    else world.store.startWith('Na szybko', ['pulldown']);
    world.save('40', '10');
    const id = world.session()?.id ?? '';
    world.store.finish();
    return { world, id };
  };

  it('is offered for one that is in no plan', async () => {
    const { world, id } = done(false);
    const onKeep = jest.fn();
    await show(world, <SummaryScreen id={id} onDone={jest.fn()} onKeep={onKeep} />);
    await tap('Zapisz w planie');
    expect(onKeep).toHaveBeenCalledTimes(1);
  });

  it('and not for one that came from the plan', async () => {
    const { world, id } = done(true);
    await show(world, <SummaryScreen id={id} onDone={jest.fn()} onKeep={jest.fn()} />);
    expect(screen.queryByText('Zapisz w planie')).toBeNull();
  });
});
