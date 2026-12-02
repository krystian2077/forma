import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { WorkoutScreen } from '@/features/workout';
import { expoNotifier } from '@/platform/notifications/expoNotifier';
import { started } from '@/features/workout/testing/setUpWorkout';
import {
  container,
  field,
  hidden,
  key,
  resting,
  saveSet,
  show,
  tap,
  typeKeys,
} from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));

// There is no host tree here that Reanimated could search for the view of an updated component.
jest.mock('react-native/Libraries/Renderer/shims/ReactFabric', () => ({
  __esModule: true,
  default: { findHostInstance_DEPRECATED: () => ({ __nativeTag: 1 }) },
}));

const openRest = () => fireEvent.press(screen.getByRole('button', { name: /^Przerwa/ }));

describe('the screen of a set', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('begins with empty fields and a button that waits', async () => {
    await show(started(), <WorkoutScreen />);
    expect(field('Seria 1, kilogramy')).toBe('puste');
    expect(field('Seria 1, powtórzenia')).toBe('puste');
    expect(screen.getByText('Ćwiczenie 1 z 3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Zapisz serię' })).toBeDisabled();
  });

  it('answers when the finger lands and saves the set that was typed', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    await key('4');
    expect(field('Seria 1, kilogramy')).toBe('4');
    await typeKeys('5');
    await tap('Dalej: powtórzenia');
    await typeKeys('12');
    await tap('Zapisz serię');
    expect(world.storedSets()).toMatchObject([{ weight_g: 45_000, reps: 12 }]);
  });

  it('a screen reader types without a finger landing', async () => {
    await show(started(), <WorkoutScreen />);
    await fireEvent(screen.getByLabelText('7'), 'accessibilityTap');
    expect(field('Seria 1, kilogramy')).toBe('7');
  });

  it('repeats the previous set only when asked, and not at all without the module', async () => {
    const { turn } = await show(started(), <WorkoutScreen />);
    await saveSet('45', '12');
    expect(field('Seria 2, kilogramy')).toBe('puste');
    await tap('Jak seria 1: 45 × 12');
    expect(field('Seria 2, kilogramy')).toBe('45');
    await turn('quickRepeat', false);
    expect(screen.queryByText(/Jak seria/)).toBeNull();
  });

  it('rests after a set, longer on request, and can be folded', async () => {
    await show(started(), <WorkoutScreen />, { ...resting, 'training.restDefault': 90 });
    await saveSet('45', '12');
    // It begins as a pill: nothing covers the keypad unasked.
    expect(screen.queryByText(/^z \d/, hidden)).toBeNull();
    await openRest();
    expect(screen.getByText('z 1:30', hidden)).toBeTruthy();
    await tap('+30 s');
    expect(screen.getByText('z 2:00', hidden)).toBeTruthy();
    await tap('Zwiń przerwę');
    expect(screen.queryByText('Pomiń')).toBeNull();
    expect(screen.getByLabelText(/Przerwa, zostało/)).toBeTruthy();
  });

  it('keeps resting while the workout is folded, and stops when it ends', async () => {
    const world = started();
    const first = await show(world, <WorkoutScreen />, resting);
    await saveSet('45', '12');
    await first.unmount();
    await show(world, <WorkoutScreen />, resting);
    await openRest();
    expect(screen.getByText('z 2:00', hidden)).toBeTruthy();
    await act(async () => void world.store.finish());
    expect(screen.queryByText('z 2:00', hidden)).toBeNull();
  });

  it('rests as long as the plan says', async () => {
    await show(started([{ key: 'pulldown', rest: 120 }]), <WorkoutScreen />, resting);
    await saveSet('45', '12');
    await openRest();
    expect(screen.getByText('z 2:00', hidden)).toBeTruthy();
  });

  it('rings at the end of the rest only for those who asked for it', async () => {
    const ring = jest.spyOn(expoNotifier, 'ringOnce').mockResolvedValue();
    const silence = jest.spyOn(expoNotifier, 'silence').mockResolvedValue();
    const plan = [{ key: 'pulldown', rest: 60 }];
    const first = await show(started(plan), <WorkoutScreen />, resting);
    await saveSet('45', '12');
    expect(ring).not.toHaveBeenCalled();
    await first.unmount();
    await show(started(plan), <WorkoutScreen />, {
      ...resting,
      'training.restNotification': true,
    });
    await saveSet('45', '12');
    expect(ring).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'rest', title: 'Koniec przerwy' }),
    );
    silence.mockClear();
    await openRest();
    await tap('Pomiń');
    expect(silence).toHaveBeenCalledWith('rest');
  });

  it('a double tap on the last set saves it and stays', async () => {
    const world = started([{ key: 'pulldown', sets: 1 }, { key: 'row' }]);
    await show(world, <WorkoutScreen />);
    const clock = jest.spyOn(performance, 'now').mockReturnValue(1000);
    await saveSet('45', '12');
    const id = world.store.view()?.exercise.id;
    await fireEvent.press(screen.getByRole('button', { name: /^Dalej:/ }));
    expect(world.store.view()?.exercise.id).toBe(id);
    clock.mockReturnValue(1500);
    await fireEvent.press(screen.getByRole('button', { name: /^Dalej:/ }));
    expect(world.store.view()?.exercise.id).not.toBe(id);
    clock.mockRestore();
  });

  it('asks for the reserve after a set only of those who want it, and keeps it', async () => {
    const world = started();
    const first = await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    expect(screen.queryByText('Zapas po serii 1')).toBeNull();
    await first.unmount();
    await show(world, <WorkoutScreen />, { 'training.reserve': true });
    await tap('Zapas: 2');
    expect(world.storedSets()).toMatchObject([{ weight_g: 45_000, reps: 12, rpe: 80 }]);
    await tap('Zapas: 2');
    expect(world.storedSets()).toMatchObject([{ rpe: null }]);
    await tap('Zapas: 4+');
    await saveSet('45', '10');
    expect(screen.getByText('Zapas po serii 2')).toBeTruthy();
    expect(world.storedSets().map(({ rpe }) => rpe)).toEqual([60, null]);
  });

  it('vibrates at the end of the rest', async () => {
    const restEnd = jest.spyOn(container.haptics, 'restEnd');
    AppState.currentState = 'active';
    await show(started([{ key: 'pulldown', rest: 1 }]), <WorkoutScreen />, resting);
    await saveSet('45', '12');
    await act(async () => void jest.advanceTimersByTime(1000));
    expect(restEnd).toHaveBeenCalledTimes(1);
  });

  it('does not rest after a warm-up, nor after the last set of the workout', async () => {
    const world = started([{ key: 'pulldown', sets: 1 }]);
    await show(world, <WorkoutScreen />, resting);
    await tap('Dodaj serię rozgrzewkową');
    await saveSet('20', '12');
    expect(screen.queryByText('Pomiń', hidden)).toBeNull();
    await saveSet('45', '12');
    expect(world.storedSets()).toHaveLength(2);
    expect(screen.queryByText('Pomiń', hidden)).toBeNull();
  });

  it('a workout that ended takes its rest with it', async () => {
    const world = started();
    const first = await show(world, <WorkoutScreen />, resting);
    await saveSet('45', '12');
    await act(async () => void world.store.finish());
    await act(async () => void world.store.start('day'));
    await first.unmount();
    await show(world, <WorkoutScreen />, resting);
    expect(screen.queryByText('Pomiń', hidden)).toBeNull();
  });

  it('offers the previous workout only to somebody who turned that on', async () => {
    const world = started();
    world.save('45', '12');
    world.store.finish();
    world.advance(60_000);
    world.store.start('day');
    const first = await show(world, <WorkoutScreen />, { 'training.firstSetFromLast': false });
    expect(screen.queryByText(/Jak ostatnio/)).toBeNull();
    await first.unmount();
    await show(world, <WorkoutScreen />, { 'training.firstSetFromLast': true });
    expect(screen.getByText(/Jak ostatnio/)).toBeTruthy();
  });

  it('moves on by itself after the last set', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    await saveSet('45', '10');
    expect(world.store.view()?.index).toBe(0);
    await act(async () => void jest.advanceTimersByTime(600));
    expect(world.store.view()?.index).toBe(1);
  });

  it('stays when another set was asked for meanwhile', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    await saveSet('45', '10');
    await tap('Dodaj serię');
    await act(async () => void jest.advanceTimersByTime(600));
    expect(world.store.view()?.index).toBe(0);
  });

  it('takes away keys that have nothing to type into, and brings them back', async () => {
    const world = started([{ key: 'pulldown', sets: 1 }]);
    await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    expect(screen.getByLabelText('7')).toBeTruthy();
    await act(async () => void jest.advanceTimersByTime(800));
    expect(screen.queryByLabelText('7')).toBeNull();
    await tap('Dodaj serię');
    expect(screen.getByLabelText('7')).toBeTruthy();
  });

  it('leads onward from an exercise that is already done', async () => {
    const world = started();
    world.save('45', '12');
    world.save('45', '10');
    await show(world, <WorkoutScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Dalej: / }));
    expect(world.store.view()?.index).toBe(1);
  });

  it('asks for both sides of an exercise done one side at a time', async () => {
    const world = started();
    world.store.go(1);
    await show(world, <WorkoutScreen />);
    await typeKeys('20');
    await tap('Dalej: powtórzenia');
    await typeKeys('10');
    expect(field('Seria 1, lewa strona, kilogramy')).toBe('20');
    await tap('Dalej: prawa strona');
    expect(field('Seria 1, prawa strona, kilogramy')).toBe('puste');
    await typeKeys('20');
    await tap('Dalej: powtórzenia');
    await typeKeys('9');
    await tap('Zapisz serię');
    expect(world.storedSets()).toHaveLength(2);
  });

  it('a screen reader goes between exercises', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    const bar = screen.getByRole('adjustable');
    await fireEvent(bar, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(world.store.view()?.index).toBe(1);
  });

  it('corrects and removes a saved set, and takes it back within five seconds', async () => {
    const world = started();
    await show(world, <WorkoutScreen />);
    await saveSet('45', '12');
    await tap('Seria 1, 45 × 12');
    await tap('Usuń serię');
    expect(world.storedSets()).toHaveLength(0);
    // In the place of the next exercise: an extra line would push "+ Seria" under the keypad.
    expect(screen.queryByText(/^Dalej: /)).toBeNull();
    await tap('Cofnij');
    expect(world.storedSets()).toHaveLength(1);
    await tap('Seria 1, 45 × 12');
    await tap('Usuń serię');
    await act(async () => void jest.advanceTimersByTime(5000));
    expect(screen.queryByText('Cofnij')).toBeNull();
  });

  it('shows how long the workout takes', async () => {
    await show(started(), <WorkoutScreen />);
    expect(screen.getByText('0:00')).toBeTruthy();
  });
});
