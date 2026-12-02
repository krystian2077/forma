import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type * as React from 'react';

import {
  SupplementFormScreen,
  SupplementScreen,
  SupplementsScreen,
  type Supplement,
} from '@/features/supplements';
import { setUp, START } from '@/features/workout/testing/setUpWorkout';

import { remindersOf } from './createSupplements';
import { container, show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('@/ui/CheckCircle', () => ({ CheckCircle: () => null }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn(), navigate: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  jest.spyOn(container.clock, 'now').mockImplementation(() => new Date(START));
});

const FORM: Omit<Supplement, 'id' | 'since'> = {
  name: 'Kreatyna',
  abbr: 'Cr',
  color: 'blue',
  dose: 2500,
  unit: 'g',
  when: 'morning',
  time: '08:00',
  days: 'daily',
  weekdays: [],
  hasReminder: false,
  left: 24,
  note: '',
};
const open = (id: string) => jest.mocked(useLocalSearchParams).mockReturnValue({ id });
type Shown = Awaited<ReturnType<typeof show>>;
const only = ({ supplements }: Shown) => supplements.view().supplements[0];
const add = (shown: Shown, changes: Partial<typeof FORM> = {}) =>
  act(async () => shown.supplements.save(null, { ...FORM, ...changes }));

describe('the form', () => {
  it('one touch fills in the name, and never a dose', async () => {
    const shown = await show(setUp(), <SupplementFormScreen />);
    await tap('Magnez');
    expect(screen.getByLabelText('Dawka').props['value']).toBe('');
    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Dawka'), '200');
    await tap('Dodaj');
    expect(only(shown)).toMatchObject({
      name: 'Magnez',
      abbr: 'Mg',
      color: 'purple',
      dose: 200_000,
    });
    expect(router.back).toHaveBeenCalled();
    expect(shown.notifier.ask).not.toHaveBeenCalled();
  });

  it.each([
    ['2,5', 2500],
    ['0.125', 125],
    ['1000', 1_000_000],
    ['abc', 0],
    ['1,2345', 0],
  ])('a dose of %s is %s thousandths', async (text, dose) => {
    const shown = await show(setUp(), <SupplementFormScreen />);
    await fireEvent.changeText(screen.getByLabelText('Nazwa'), ' Cynk ');
    await fireEvent.changeText(screen.getByLabelText('Dawka'), text);
    if (dose === 0) return expect(screen.getByRole('button', { name: 'Dodaj' })).toBeDisabled();
    await tap('Dodaj');
    expect(only(shown)).toMatchObject({ name: 'Cynk', abbr: 'Cy', dose });
    return undefined;
  });

  it('chosen days need at least one, and are kept in order', async () => {
    const shown = await show(setUp(), <SupplementFormScreen />);
    await tap('Kreatyna');
    await fireEvent.changeText(screen.getByLabelText('Dawka'), '5');
    const pickers = () => shown.container.queryAll(({ type }) => type === 'Picker');
    await act(async () => pickers()[1]?.props['onSelectionChange']('weekdays'));
    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeDisabled();
    await tap('Pt');
    await tap('Wt');
    await tap('Śr');
    await tap('Śr');
    await tap('Dodaj');
    expect(only(shown)).toMatchObject({ days: 'weekdays', weekdays: [2, 5] });
  });
});

describe('one supplement', () => {
  async function details(changes: Partial<typeof FORM> = {}, count = 1) {
    const world = setUp();
    const first = await show(world, <SupplementsScreen />);
    for (let added = 0; added < count; added += 1) await add(first, changes);
    const id = first.supplements.view().supplements.at(-1)?.id ?? '';
    await act(async () => first.unmount());
    open(id);
    return { world, id };
  }

  it('tells the last weeks, the month, the package and the note', async () => {
    const { world } = await details({ note: 'Do wody' });
    await show(world, <SupplementScreen />);
    // No streak to lose: the days it was taken of the days it was due (R-169).
    expect(screen.queryByText('Dni z rzędu')).toBeNull();
    expect(screen.getByText('4 tygodnie')).toBeTruthy();
    expect(screen.getAllByText('z 1')).toHaveLength(2);
    expect(screen.getByText('Zostały 24 porcje')).toBeTruthy();
    expect(screen.getByText(/^skończy się około /)).toBeTruthy();
    expect(screen.getByText('Do wody')).toBeTruthy();
  });

  it('without a package and a note it does not speak of them', async () => {
    const { world } = await details({ left: null });
    await show(world, <SupplementScreen />);
    expect(screen.queryByText('Opakowanie')).toBeNull();
    expect(screen.queryByText('Notatka')).toBeNull();
  });

  it('goes back when it is removed', async () => {
    const { world, id } = await details();
    const shown = await show(world, <SupplementScreen />);
    expect(router.back).not.toHaveBeenCalled();
    await act(async () => shown.supplements.remove(id));
    expect(router.back).toHaveBeenCalled();
  });

  it('corrects the one it was opened for', async () => {
    const { world, id } = await details({ name: 'Cynk' }, 2);
    const shown = await show(world, <SupplementFormScreen />);
    expect(id).toBe('supplement-2');
    await fireEvent.changeText(screen.getByLabelText('Dawka'), '5');
    await tap('Zapisz');
    const doses = shown.supplements.view().supplements.map((one) => [one.id, one.dose]);
    expect(doses).toEqual([
      ['supplement-1', 2500],
      [id, 5000],
    ]);
  });

  it('is corrected and removed in the form', async () => {
    const { world, id } = await details();
    const shown = await show(world, <SupplementFormScreen />);
    expect(screen.getByLabelText('Dawka').props['value']).toBe('2,5');
    await fireEvent.changeText(screen.getByLabelText('Dawka'), '5');
    await tap('Zapisz');
    expect(only(shown)).toMatchObject({ id, dose: 5000, left: 24 });
    expect(shown.supplements.view().supplements).toHaveLength(1);
    await tap('Usuń suplement');
    expect(shown.supplements.view().supplements).toEqual([]);
    expect(router.dismissTo).toHaveBeenCalledWith('/supplements');
  });
});

describe('reminders', () => {
  it('ring only for those who wanted it, at their hour, on their days', async () => {
    const shown = await show(setUp(), <SupplementsScreen />);
    await add(shown);
    await add(shown, {
      name: 'Magnez',
      hasReminder: true,
      time: '21:30',
      days: 'weekdays',
      weekdays: [2, 4],
    });
    await add(shown, { name: 'Białko', hasReminder: true, time: null, when: 'post' });
    expect(remindersOf(shown.supplements)).toMatchObject([
      { title: 'Magnez', time: '21:30', weekdays: [2, 4], isEnabled: true },
    ]);
    await act(async () => undefined);
    expect(shown.notifier.replace).toHaveBeenLastCalledWith([
      expect.objectContaining({ title: 'Magnez', weekday: 2, hour: 21, minute: 30 }),
      expect.objectContaining({ title: 'Magnez', weekday: 4, hour: 21, minute: 30 }),
    ]);
  });

  it('the system is asked only when somebody wants to be reminded', async () => {
    const shown = await show(setUp(), <SupplementFormScreen />);
    await tap('Magnez');
    await fireEvent.changeText(screen.getByLabelText('Dawka'), '200');
    await act(async () =>
      shown.container
        .queryAll(({ type, props }) => type === 'Toggle' && props['label'] === 'Przypomnienie')
        .forEach((toggle) => toggle.props['onIsOnChange'](true)),
    );
    await tap('Dodaj');
    expect(only(shown)?.hasReminder).toBe(true);
    expect(shown.notifier.ask).toHaveBeenCalledTimes(1);
  });

  it('around a workout there is no hour, so nothing to remind of', async () => {
    const shown = await show(setUp(), <SupplementFormScreen />);
    await tap('Białko');
    await fireEvent.changeText(screen.getByLabelText('Dawka'), '30');
    await tap('Po treningu');
    expect(screen.queryByText('Przypomnienie')).toBeNull();
    await tap('Dodaj');
    expect(only(shown)).toMatchObject({ when: 'post', time: null, hasReminder: false });
  });

  it('days of training follow the plan', async () => {
    const world = setUp();
    const shown = await show(world, <SupplementsScreen />);
    await add(shown, { days: 'training', hasReminder: true });
    const day = shown.plan.store.plan()?.days[0];
    expect(remindersOf(shown.supplements)[0]?.weekdays).toEqual(day?.weekdays);
    await act(async () => world.local.remove('plan_days', 'day'));
    expect(remindersOf(shown.supplements)[0]?.weekdays).toEqual([]);
  });
});
