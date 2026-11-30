import { AppState, Linking } from 'react-native';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { SettingsScreen } from '@/features/preferences';
import { ReminderSheet, RemindersScreen } from '@/features/reminders';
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

const toggles = () => screen.container.queryAll(({ type }) => type === 'Toggle');
const picker = () => screen.container.queryAll(({ type }) => type === 'DatePicker')[0];
const write = (text: string) => fireEvent.changeText(screen.getByLabelText('Co przypomnieć'), text);

const comeBack = () =>
  jest
    .mocked(AppState.addEventListener)
    .mock.calls.forEach(([event, listener]) => event === 'change' && listener('active'));

beforeEach(() => {
  jest.spyOn(AppState, 'addEventListener');
});

describe('reminders', () => {
  it('are made of a text, a time and days', async () => {
    const { reminders, notifier } = await show(setUp(), <RemindersScreen />);
    expect(screen.getByRole('button', { name: 'Dodaj przypomnienie' })).toBeDisabled();
    await write('Kreatyna');
    await act(async () => picker()?.props['onDateChange'](new Date(2026, 0, 1, 21, 5)));
    for (const day of ['wtorek', 'czwartek', 'sobota', 'niedziela']) await tap(day);
    await tap('Dodaj przypomnienie');
    expect(reminders.all()).toMatchObject([
      { title: 'Kreatyna', time: '21:05', weekdays: [1, 3, 5], isEnabled: true },
    ]);
    expect(notifier.ask).toHaveBeenCalledTimes(1);
    expect(screen.getByText('pn, śr, pt · 21:05')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Dodaj przypomnienie' })).toBeDisabled();
  });

  it('need a day, and a day comes back in its place', async () => {
    const { reminders } = await show(setUp(), <RemindersScreen />);
    await write('Kreatyna');
    const days = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
    for (const day of days) await tap(day);
    expect(screen.getByRole('button', { name: 'Dodaj przypomnienie' })).toBeDisabled();
    await tap('środa');
    await tap('poniedziałek');
    await tap('Dodaj przypomnienie');
    expect(reminders.all()[0]?.weekdays).toEqual([1, 3]);
  });

  it('are switched and opened', async () => {
    const { reminders } = await show(setUp(), <RemindersScreen />);
    await write('Kreatyna');
    await tap('Dodaj przypomnienie');
    await act(async () => toggles()[0]?.props['onIsOnChange'](false));
    expect(reminders.all()[0]?.isEnabled).toBe(false);
    await tap('Kreatyna, Codziennie · 08:00');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/settings/reminder',
      params: { id: reminders.all()[0]?.id },
    });
  });

  it('say calmly that the phone does not allow them', async () => {
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const { notifier } = await show(setUp(), <RemindersScreen />);
    notifier.isAllowed.mockResolvedValue(false);
    notifier.ask.mockResolvedValue(false);
    await act(async () => comeBack());
    // With nothing to ring there is nothing to say.
    await act(async () => undefined);
    expect(screen.queryByText(/^Brak zgody/)).toBeNull();
    await write('Kreatyna');
    await tap('Dodaj przypomnienie');
    await act(async () => undefined);
    expect(screen.getByText(/^Brak zgody/)).toBeTruthy();
    await tap('Ustawienia');
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('are removed after asking', async () => {
    const world = setUp();
    const row = { created_at: 1, title: 'A', time: '08:00', weekdays: [1], enabled: true };
    world.local.save('reminders', 'one', { ...row, kind: 'custom' });
    params({ id: 'one' });
    const { reminders } = await show(world, <ReminderSheet />);
    expect(screen.getByRole('header', { name: 'A' })).toBeTruthy();
    await tap('Zostaw');
    expect(reminders.all()).toHaveLength(1);
    await tap('Usuń przypomnienie');
    expect(reminders.all()).toEqual([]);
  });

  it('are counted in the settings', async () => {
    const { reminders } = await show(setUp(), <SettingsScreen />);
    await tap('Przypomnienia, brak');
    expect(router.push).toHaveBeenCalledWith('/settings/reminders');
    await act(async () => void reminders.add({ title: 'A', time: '08:00', weekdays: [1] }));
    expect(screen.getByRole('button', { name: 'Przypomnienia, włączone: 1' })).toBeTruthy();
    await act(async () => reminders.setEnabled(reminders.all()[0]?.id ?? '', false));
    expect(screen.getByRole('button', { name: 'Przypomnienia, brak' })).toBeTruthy();
  });
});
