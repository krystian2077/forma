import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AccountScreen, RemoveAccountScreen } from '@/features/preferences';
import { GoalSheet, HeightSheet, MeScreen, NameSheet, WeightSheet } from '@/features/profile';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { hidden, show, tap } from './testing/showWorkout';

const mockShare = jest.fn<Promise<void>, [string, string]>();
jest.mock('@/platform/files/shareText', () => ({
  shareText: (name: string, text: string) => mockShare(name, text),
}));
const mockPick = jest.fn<Promise<string | null>, []>();
jest.mock('@/platform/files/pickText', () => ({ pickText: () => mockPick() }));
jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
// Its drawing is animated by properties of a native view, which is not here.
jest.mock('@/ui/CheckCircle', () => ({ CheckCircle: 'CheckCircle' }));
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

const PROFILE = {
  created_at: new Date(2026, 6, 5).getTime(),
  display_name: 'Ada',
  height_mm: 1680,
  birth_year: null,
  goal: null,
  weight_unit: 'kg',
  distance_unit: 'km',
  locale: 'pl',
  onboarding_step: 'done',
} as const;

function known() {
  const world = setUp();
  world.local.save('profile', 'p', PROFILE);
  return world;
}

const trained = () => {
  const world = known();
  world.store.start('day');
  world.save('45', '12');
  world.store.finish();
  return world;
};

describe('Ja', () => {
  it('says who one is and what was done', async () => {
    const { history } = await show(trained(), <MeScreen />);
    await act(async () => history.start());
    expect(screen.getByRole('header', { name: 'Ada' })).toBeTruthy();
    expect(screen.getByText('Z Formą od lipca 2026')).toBeTruthy();
    expect(screen.getByLabelText('1 trening')).toBeTruthy();
    expect(screen.getByLabelText('0,5\u00a0t podniesione')).toBeTruthy();
  });

  it.each([
    ['Edytuj', '/me/name'],
    ['Wzrost, 168\u00a0cm', '/me/height'],
    ['Waga, dodaj', '/me/weight'],
    ['Cel, dodaj', '/me/goal'],
    ['Rekordy i odznaki', '/history/records'],
    ['Ustawienia', '/settings'],
    ['Konto i dane', '/settings/account'],
  ])('%s leads to %s', async (name, address) => {
    await show(known(), <MeScreen />);
    await tap(name);
    expect(router.push).toHaveBeenCalledWith(address);
  });

  it('before the profile arrives there is nothing to change', async () => {
    const { turn } = await show(setUp(), <MeScreen />);
    expect(screen.getByRole('header', { name: 'Twoje imię' })).toBeTruthy();
    expect(screen.queryByText('Edytuj')).toBeNull();
    expect(screen.queryByText('Wzrost')).toBeNull();
    await turn('records', false);
    expect(screen.queryByText('Rekordy i odznaki')).toBeNull();
    expect(screen.queryByText('rekordów')).toBeNull();
  });
});

describe('what one tells about oneself', () => {
  it('the name', async () => {
    const { person } = await show(known(), <NameSheet />);
    await fireEvent.changeText(screen.getByLabelText('Imię'), ' Ewa ');
    await tap('Zapisz');
    expect(person.view()?.name).toBe('Ewa');
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('the height, only after saving', async () => {
    const { person } = await show(known(), <HeightSheet />);
    await tap('Co 10 cm: więcej');
    await tap('Co 1 cm: mniej');
    expect(person.view()?.heightMm).toBe(1680);
    await tap('Zapisz');
    expect(person.view()?.heightMm).toBe(1770);
  });

  it('the goal', async () => {
    const { person } = await show(known(), <GoalSheet />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Siła' }));
    expect(person.view()?.goal).toBe('strength');
  });

  it('the weight, one a day', async () => {
    const { bodyWeight } = await show(known(), <WeightSheet />);
    await tap('Co 1 kg: mniej');
    await tap('Co 0,1 kg: więcej');
    await tap('Zapisz');
    expect(bodyWeight.all()).toEqual([{ date: '2026-11-30', grams: 69_100 }]);
  });

  it('the weight is drawn from the second day on', async () => {
    const world = known();
    const { bodyWeight } = await show(world, <WeightSheet />);
    await act(async () => bodyWeight.save('2026-11-29', 61_000));
    expect(screen.queryByLabelText('Waga z ostatnich 30 dni')).toBeNull();
    await act(async () => bodyWeight.save('2026-11-30', 61_400));
    expect(screen.getByLabelText('Waga z ostatnich 30 dni')).toBeTruthy();
    await act(async () => bodyWeight.save('2026-09-01', 70_000));
    expect(screen.queryByText('1\u00a0wrz', hidden)).toBeNull();
    expect(screen.getByText('29\u00a0lis', hidden)).toBeTruthy();
  });
});

describe('the account', () => {
  it.each([
    [{ isRunning: true, last: 'Done' }, 'synchronizuję…'],
    [{ isRunning: false, last: null }, 'synchronizuję…'],
    [{ isRunning: false, last: 'Done' }, 'aktualna'],
    [{ isRunning: false, last: 'Offline' }, /^Czeka na połączenie/],
    [{ isRunning: false, last: 'ServerFailed' }, /^Nie udało się/],
    [{ isRunning: false, last: 'Crashed' }, /^Nie udało się/],
    [{ isRunning: false, last: 'SignedOut' }, /^Sesja wygasła/],
  ])('%j says %s', async (status, text) => {
    const { account } = await show(setUp(), <AccountScreen />);
    await act(async () => account.setStatus(status));
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('tries again when asked', async () => {
    const { account } = await show(setUp(), <AccountScreen />);
    expect(screen.queryByText('Spróbuj')).toBeNull();
    await act(async () => account.setStatus({ isRunning: false, last: 'ServerFailed' }));
    await tap('Spróbuj');
    expect(account.scope.sync.request).toHaveBeenCalledTimes(1);
  });

  it('signs in again after the session ended', async () => {
    const { account } = await show(setUp(), <AccountScreen />);
    await act(async () => account.setStatus({ isRunning: false, last: 'SignedOut' }));
    await tap('Zaloguj');
    expect(account.enter).toHaveBeenCalledTimes(1);
  });

  it('gives a file with every set', async () => {
    mockShare.mockResolvedValue();
    await show(trained(), <AccountScreen />);
    await tap('Eksportuj dane, CSV');
    const [name, text] = mockShare.mock.calls[0] ?? [];
    expect(name).toBe('forma.csv');
    expect(text).toContain('2026-11-30;Góra;Lat pulldown;1;;;45;12');
  });

  it('saves a whole copy and brings back only what is missing', async () => {
    mockShare.mockResolvedValue();
    await show(trained(), <AccountScreen />);
    await tap(
      'Zapisz pełną kopię, Wszystkie treningi, plany i ćwiczenia w jednym pliku. Zachowaj go, gdzie chcesz.',
    );
    await act(async () => undefined);
    const [name = '', text = ''] = mockShare.mock.calls[0] ?? [];
    expect(name).toMatch(/^forma-kopia-\d{4}-\d{2}-\d{2}\.json$/);
    expect(text).toContain('"forma-backup"');
    mockPick.mockResolvedValue(text);
    await fireEvent.press(screen.getByRole('button', { name: /^Przywróć z kopii/ }));
    await act(async () => undefined);
    expect(screen.getByText('Przywrócono. Treningów z kopii: 0')).toBeTruthy();
    mockPick.mockResolvedValue('{"format":"else"}');
    await fireEvent.press(screen.getByRole('button', { name: /^Przywróć z kopii/ }));
    await act(async () => undefined);
    expect(screen.getByText(/To nie jest kopia Formy/)).toBeTruthy();
  });

  it('says when the file could not be made', async () => {
    mockShare.mockRejectedValue(new Error('disk'));
    await show(setUp(), <AccountScreen />);
    await tap('Eksportuj dane, CSV');
    await act(async () => undefined);
    expect(screen.getByText('Nie udało się przygotować pliku.')).toBeTruthy();
  });

  it('signs out once', async () => {
    const { account } = await show(setUp(), <AccountScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Wyloguj się/ }));
    expect(account.active.signOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /^Wyloguj się/ })).toBeNull();
  });

  it('leads to removing it', async () => {
    await show(setUp(), <AccountScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Usuń konto/ }));
    expect(router.push).toHaveBeenCalledWith('/settings/remove-account');
  });
});

describe('removing the account', () => {
  it('clears the phone only after the server did', async () => {
    const { account } = await show(setUp(), <RemoveAccountScreen />);
    account.scope.remover.remove.mockResolvedValue({ ok: true, value: null });
    await tap('Usuń konto na zawsze');
    expect(account.active.eraseAndSignOut).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Offline', /^Brak połączenia/],
    ['Refused', /^Sesja wygasła/],
    ['ServerFailed', /^Serwer nie odpowiedział/],
  ])('%s leaves everything, and can be tried again', async (error, text) => {
    const { account } = await show(setUp(), <RemoveAccountScreen />);
    account.scope.remover.remove.mockResolvedValue({ ok: false, error });
    await tap('Usuń konto na zawsze');
    expect(screen.getByText(text)).toBeTruthy();
    expect(account.active.eraseAndSignOut).not.toHaveBeenCalled();
    await tap('Usuń konto na zawsze');
    expect(account.scope.remover.remove).toHaveBeenCalledTimes(2);
  });

  it('is asked of the server once, however often it is touched', async () => {
    const { account } = await show(setUp(), <RemoveAccountScreen />);
    account.scope.remover.remove.mockReturnValue(new Promise(() => undefined));
    await tap('Usuń konto na zawsze');
    expect(screen.getByRole('button', { name: 'Usuń konto na zawsze' })).toBeDisabled();
    await tap('Usuń konto na zawsze');
    expect(account.scope.remover.remove).toHaveBeenCalledTimes(1);
  });

  it('offers a copy first, and the way back', async () => {
    mockShare.mockResolvedValue();
    await show(trained(), <RemoveAccountScreen />);
    // The full copy, the one that can be restored, not the CSV export.
    await tap(
      'Najpierw zapisz pełną kopię, treningi, plany i ćwiczenia w jednym pliku, do przywrócenia bez konta',
    );
    await act(async () => undefined);
    expect(mockShare.mock.calls[0]?.[0]).toMatch(/^forma-kopia-/);
    await tap('Zostaję');
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});
