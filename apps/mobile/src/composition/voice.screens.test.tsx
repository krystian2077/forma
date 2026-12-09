import { act, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { WorkoutScreen } from '@/features/workout';
import { started } from '@/features/workout/testing/setUpWorkout';

import { field, saveSet, show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

const VOICE = { 'modules.voice': true, 'modules.quickRepeat': true };

const progress = () =>
  screen.getAllByLabelText('Postęp treningu')[0]?.props['accessibilityValue'].text;

type Shown = Awaited<ReturnType<typeof show>>;

/** The microphone, then a sentence heard to its end. */
async function say({ speech }: Shown, text: string) {
  await tap('Wpisz głosem');
  await act(async () => speech.say(text));
}

describe('wpis głosem', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('is not there until the module is turned on', async () => {
    await show(started(), <WorkoutScreen />);
    expect(screen.queryByLabelText('Wpisz głosem')).toBeNull();
  });

  it('listens, shows what it heard and saves the set only once confirmed', async () => {
    const world = started();
    const shown = await show(world, <WorkoutScreen />, VOICE);
    await tap('Wpisz głosem');
    expect(screen.getByText('Słucham…')).toBeTruthy();
    expect(shown.speech.hints).toContain('powtórzeń');
    await act(async () => shown.speech.say('sześćdziesiąt na dziesięć'));
    expect(screen.getByText('„sześćdziesiąt na dziesięć”')).toBeTruthy();
    expect(screen.getByText('60 kg')).toBeTruthy();
    expect(screen.getByText('10 powt.')).toBeTruthy();
    expect(world.storedSets()).toEqual([]);
    await tap('Zapisz serię 1');
    expect(world.storedSets()).toMatchObject([{ weight_g: 60_000, reps: 10 }]);
    expect(screen.queryByText('Słucham…')).toBeNull();
    expect(field('Seria 2, kilogramy')).toBe('puste');
  });

  it('drops what it heard when cancelled', async () => {
    const world = started();
    const shown = await show(world, <WorkoutScreen />, VOICE);
    await say(shown, 'sześćdziesiąt na dziesięć');
    await tap('Anuluj');
    expect(world.storedSets()).toEqual([]);
    expect(field('Seria 1, kilogramy')).toBe('puste');
    expect(shown.speech.isListening()).toBe(false);
  });

  it('asks for what is missing and listens again', async () => {
    const world = started();
    const shown = await show(world, <WorkoutScreen />, VOICE);
    await say(shown, 'dziesięć powtórzeń');
    expect(screen.getByText(/Powiedz jeszcze ciężar/)).toBeTruthy();
    await tap('Powtórz');
    await act(async () => shown.speech.say('pięćdziesiąt kilo na osiem'));
    await tap('Zapisz serię 1');
    expect(world.storedSets()).toMatchObject([{ weight_g: 50_000, reps: 8 }]);
  });

  it('says so when it did not understand, and when it heard nothing', async () => {
    const shown = await show(started(), <WorkoutScreen />, VOICE);
    await say(shown, 'dzień dobry');
    expect(screen.getByText(/Nie zrozumiałem/)).toBeTruthy();
    await tap('Powtórz');
    await act(async () => shown.speech.end(null));
    expect(screen.getByText('Nic nie usłyszałem.')).toBeTruthy();
  });

  it('repeats the previous set with "tak samo"', async () => {
    const world = started();
    const shown = await show(world, <WorkoutScreen />, VOICE);
    await saveSet('45', '12');
    await say(shown, 'tak samo');
    expect(screen.getByText('45 × 12')).toBeTruthy();
    await tap('Zapisz serię 2');
    expect(world.storedSets()).toMatchObject([
      { weight_g: 45_000, reps: 12 },
      { weight_g: 45_000, reps: 12 },
    ]);
  });

  it('skips the exercise only after asking', async () => {
    const shown = await show(started(), <WorkoutScreen />, VOICE);
    expect(progress()).toBe('Ćwiczenie 1 z 3');
    await say(shown, 'pomiń');
    expect(screen.getByText(/^Pominąć ćwiczenie/)).toBeTruthy();
    await tap('Pomiń');
    expect(progress()).toBe('Ćwiczenie 2 z 3');
  });

  it('fills only the side that was said', async () => {
    const world = started([{ key: 'squat', isUnilateral: true, sets: 1 }]);
    const shown = await show(world, <WorkoutScreen />, VOICE);
    await say(shown, 'lewa dwadzieścia na osiem');
    expect(screen.getByText('Lewa')).toBeTruthy();
    await tap('Wpisz');
    expect(field('Seria 1, lewa strona, kilogramy')).toBe('20');
    expect(field('Seria 1, prawa strona, kilogramy')).toBe('puste');
    expect(world.storedSets()).toEqual([]);
    await say(shown, 'prawa dwadzieścia na siedem');
    await tap('Zapisz serię 1');
    expect(world.storedSets()).toMatchObject([
      { side: 'left', weight_g: 20_000, reps: 8 },
      { side: 'right', weight_g: 20_000, reps: 7 },
    ]);
  });

  it('adds a warm-up when one is said', async () => {
    const world = started();
    const shown = await show(world, <WorkoutScreen />, VOICE);
    await say(shown, 'rozgrzewka dwadzieścia na dziesięć');
    expect(screen.getByText('Rozgrzewka')).toBeTruthy();
    await tap('Zapisz rozgrzewkę');
    expect(world.storedSets()).toMatchObject([{ is_warmup: true, weight_g: 20_000, reps: 10 }]);
    expect(field('Seria 1, kilogramy')).toBe('puste');
  });

  it('takes reps alone for an exercise without weight', async () => {
    const world = started([{ key: 'push_up', setType: 'reps_only', sets: 1 }]);
    const shown = await show(world, <WorkoutScreen />, VOICE);
    await say(shown, 'piętnaście');
    await tap('Zapisz serię 1');
    expect(world.storedSets()).toMatchObject([{ reps: 15 }]);
  });

  it('has no microphone for a set of time', async () => {
    await show(started([{ key: 'plank', setType: 'time', sets: 1 }]), <WorkoutScreen />, VOICE);
    expect(screen.queryByLabelText('Wpisz głosem')).toBeNull();
  });

  it('sends to Settings when the microphone is not allowed', async () => {
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const shown = await show(started(), <WorkoutScreen />, VOICE);
    await tap('Wpisz głosem');
    await act(async () => shown.speech.end('denied'));
    expect(screen.getByText(/nie ma dostępu do mikrofonu/)).toBeTruthy();
    await tap('Otwórz Ustawienia');
    expect(open).toHaveBeenCalled();
  });
});
