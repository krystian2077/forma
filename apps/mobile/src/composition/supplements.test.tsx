import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type * as React from 'react';

import { LocalDate } from '@/core/domain/LocalDate';
import { SupplementScreen, SupplementsScreen, type Supplement } from '@/features/supplements';
import { setUp, START } from '@/features/workout/testing/setUpWorkout';
import { supplementLogs } from '@/platform/db/schema/wellbeing';
import { supplementsCard } from '@/modules/supplements/supplementsCard';

import { container, show } from './testing/showWorkout';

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
type Shown = Awaited<ReturnType<typeof show>>;
const only = ({ supplements }: Shown) => supplements.view().supplements[0];
const add = (shown: Shown, changes: Partial<typeof FORM> = {}) =>
  act(async () => shown.supplements.save(null, { ...FORM, ...changes }));
const box = (name = 'Kreatyna') => screen.getByRole('checkbox', { name: `Wzięte: ${name}` });

describe('today', () => {
  it('with nothing yet, it says what it is for', async () => {
    await show(setUp(), <SupplementsScreen />);
    expect(screen.getByText('Jeszcze nic tu nie ma')).toBeTruthy();
  });

  it('is ticked off with one touch, and taken back with another', async () => {
    const world = setUp();
    const shown = await show(world, <SupplementsScreen />);
    await add(shown);
    expect(screen.getByText('Zostało: Kreatyna')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Kreatyna, 2,5.g$/ })).toBeTruthy();
    expect(box()).not.toBeChecked();
    await fireEvent.press(box());
    expect(box()).toBeChecked();
    expect(screen.getByText('Wszystko na dziś')).toBeTruthy();
    expect(screen.getByText('1/1', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Kreatyna, 2,5.g · wzięte \d/ })).toBeTruthy();
    expect(only(shown)?.left).toBe(23);
    await fireEvent.press(box());
    expect(box()).not.toBeChecked();
    expect(only(shown)?.left).toBe(24);
    expect(shown.supplements.view().taken).toEqual([]);
  });

  it('an empty package stays empty, and one nobody counts is not counted', async () => {
    const shown = await show(setUp(), <SupplementsScreen />);
    await add(shown, { left: 0 });
    await fireEvent.press(box());
    expect(only(shown)?.left).toBe(0);
    // Taken out of an empty package by mistake: there is nothing to put back.
    await fireEvent.press(box());
    expect(only(shown)?.left).toBe(0);
    await add(shown, { name: 'Magnez', left: null });
    await fireEvent.press(box('Magnez'));
    expect(shown.supplements.view().supplements[1]?.left).toBeNull();
  });

  it('a dose ticked on two phones is taken back on both', async () => {
    const world = setUp();
    const shown = await show(world, <SupplementsScreen />);
    await add(shown);
    const id = only(shown)?.id ?? '';
    await fireEvent.press(box());
    const [mine] = world.db.select().from(supplementLogs).all();
    await act(async () =>
      world.local.save('supplement_logs', 'other', {
        created_at: 1,
        supplement_id: id,
        date: mine?.date ?? '',
        taken_at: 1,
        skipped: false,
      }),
    );
    await fireEvent.press(box());
    expect(box()).not.toBeChecked();
  });

  it('what was taken yesterday is to be taken again today', async () => {
    const world = setUp();
    const shown = await show(world, <SupplementsScreen />);
    await add(shown);
    const take = (id: string, date: string) =>
      world.local.save('supplement_logs', id, {
        created_at: 1,
        supplement_id: only(shown)?.id ?? '',
        date,
        taken_at: 1,
        skipped: false,
      });
    await act(async () =>
      take('yesterday', LocalDate.fromInstant(new Date(START)).plusDays(-1).toString()),
    );
    expect(box()).not.toBeChecked();
    await act(async () => take('ages ago', '2020-01-01'));
    expect(shown.supplements.view().taken).toHaveLength(1);
  });

  it('a skipped dose is not a taken one', async () => {
    const world = setUp();
    const shown = await show(world, <SupplementsScreen />);
    await add(shown);
    await fireEvent.press(box());
    const date = shown.supplements.view().taken[0]?.date ?? '';
    await fireEvent.press(box());
    await act(async () =>
      world.local.save('supplement_logs', 'skipped', {
        created_at: 1,
        supplement_id: only(shown)?.id ?? '',
        date,
        taken_at: 1,
        skipped: true,
      }),
    );
    expect(box()).not.toBeChecked();
  });

  it('on other days there is nothing to take', async () => {
    const shown = await show(setUp(), <SupplementsScreen />);
    await add(shown, { days: 'weekdays', weekdays: [] });
    expect(screen.getByText('Dziś nic do wzięcia')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('the card of the main screen counts with it', async () => {
    const shown = await show(setUp(), <supplementsCard.Card size="small" config={{}} />);
    await add(shown);
    expect(screen.getByText('0 z 1')).toBeTruthy();
    const today = new Date(START).toISOString().slice(0, 10);
    await act(async () => void shown.supplements.toggle(only(shown)?.id ?? '', today));
    expect(screen.getByText('1 z 1')).toBeTruthy();
  });
});

describe('one supplement', () => {
  it('counts the last four weeks and lets a recent day be ticked from its dots', async () => {
    const world = setUp();
    const shown = await show(world, <SupplementsScreen />);
    await add(shown);
    const id = only(shown)?.id ?? '';
    jest.mocked(useLocalSearchParams).mockReturnValue({ id });
    await show(world, <SupplementScreen />);
    expect(screen.getByText('4 tygodnie')).toBeTruthy();
    const dot = screen.getByRole('button', { name: /, niewzięte$/ });
    await fireEvent.press(dot);
    expect(screen.getByRole('button', { name: /, wzięte$/ })).toBeTruthy();
  });
});
