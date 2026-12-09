import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  AppearanceScreen,
  HelpScreen,
  ModuleScreen,
  ModulesScreen,
  MotionScreen,
  PresetSheet,
  ResetSheet,
  SettingsScreen,
  TrainingSettingsScreen,
} from '@/features/preferences';
import { WorkoutScreen } from '@/features/workout';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { show, tap } from './testing/showWorkout';

const mockShare = jest.fn<Promise<void>, [string, string]>();
jest.mock('@/platform/files/shareText', () => ({
  shareText: (name: string, text: string) => mockShare(name, text),
}));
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

const byName = (name: string) =>
  screen.container.queryAll(
    ({ type, props }) =>
      (type === 'Toggle' && props['label'] === name) ||
      (type === 'Picker' && props['label'] === name),
  );
const toggle = (name: string, isOn: boolean) =>
  act(async () => byName(name)[0]?.props['onIsOnChange'](isOn));
const choose = (name: string, value: string) =>
  act(async () => byName(name)[0]?.props['onSelectionChange'](value));
const search = (text: string) =>
  fireEvent.changeText(screen.getByLabelText('Szukaj w ustawieniach'), text);

describe('the settings', () => {
  it.each([
    ['Moduły, 4 z 16 włączonych', '/settings/modules'],
    ['Wygląd, Niebieski · ciemny', '/settings/appearance'],
    ['Wibracje i ruch, Pełne', '/settings/motion'],
    ['Domyślna przerwa, 2–3 min', '/settings/training'],
    ['Trening, start, serie, przerwa', '/settings/training'],
    ['Podsumowanie, co widzisz po treningu', '/workout/customize'],
    ['Konto i dane, kopia, eksport, prywatność', '/settings/account'],
    ['Pomoc, pytania i odpowiedzi', '/settings/help'],
    ['Przywróć prosty układ', '/settings/reset'],
  ])('%s leads to %s', async (name, address) => {
    await show(setUp(), <SettingsScreen />);
    await tap(name);
    expect(router.push).toHaveBeenCalledWith(address);
  });

  it('switch at once', async () => {
    const { setting } = await show(setUp(), <SettingsScreen />);
    await toggle('Ekran nie gaśnie', false);
    expect(setting('training.keepAwake')).toBe(false);
  });

  it('are found by name and by other words, and switched there', async () => {
    const { setting } = await show(setUp(), <SettingsScreen />);
    await search('odpoczynek');
    expect(screen.getByRole('button', { name: 'Domyślna przerwa, Trening' })).toBeTruthy();
    expect(screen.queryByText('Wszystko')).toBeNull();
    await search('zapis');
    await toggle('Zapis serii', false);
    expect(setting('haptics.setSaved')).toBe(false);
    await tap('Zapis serii, Wibracje i ruch');
    expect(router.push).toHaveBeenCalledWith('/settings/motion');
  });

  it('find modules as well', async () => {
    await show(setUp(), <SettingsScreen />);
    await search('timer');
    await fireEvent.press(screen.getByRole('button', { name: /^Timer przerwy/ }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/settings/module/[id]',
      params: { id: 'restTimer' },
    });
  });

  it('say when nothing matches, and come back', async () => {
    await show(setUp(), <SettingsScreen />);
    await search('zzz');
    expect(screen.getByText('Nic takiego nie ma. Spróbuj innego słowa.')).toBeTruthy();
    await search('');
    expect(screen.getByText('Wszystko')).toBeTruthy();
  });
});

describe('training', () => {
  it('changes the rest by half a minute, never below none', async () => {
    const { setting } = await show(setUp(), <TrainingSettingsScreen />);
    expect(screen.getByText('2–3 min')).toBeTruthy();
    await tap('Domyślna przerwa: więcej');
    expect(setting('training.restDefault')).toBe(0);
    await tap('Domyślna przerwa: więcej');
    expect(screen.getByText('0:30')).toBeTruthy();
    for (let step = 0; step < 4; step += 1) await tap('Domyślna przerwa: mniej');
    expect(screen.getByText('2–3 min')).toBeTruthy();
  });
});

describe('warm-up sets', () => {
  it('can be taken off the screen of a set', async () => {
    const world = setUp();
    world.store.start('day');
    await show(world, <WorkoutScreen />);
    expect(screen.getByLabelText('Dodaj serię rozgrzewkową')).toBeTruthy();
  });

  it('and their button is gone', async () => {
    const world = setUp();
    world.store.start('day');
    await show(world, <WorkoutScreen />, { 'training.warmupSets': false });
    expect(screen.queryByLabelText('Dodaj serię rozgrzewkową')).toBeNull();
    expect(screen.getByLabelText('Dodaj serię')).toBeTruthy();
  });
});

describe('the look', () => {
  it('changes the color, the theme and the background', async () => {
    const { setting } = await show(setUp(), <AppearanceScreen />);
    await choose('Motyw', 'light');
    expect(setting('appearance.mode')).toBe('light');
    // A light theme has only one background.
    expect(byName('Tło')).toHaveLength(0);
    await choose('Motyw', 'system');
    await choose('Tło', 'graphite');
    expect(setting('appearance.background')).toBe('graphite');
    expect(screen.getAllByRole('radio')).toHaveLength(8 + 3);
  });

  it('draws the muscle map on the chosen figure', async () => {
    const { setting } = await show(setUp(), <AppearanceScreen />);
    expect(screen.getByRole('radio', { name: 'Neutralna' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Kobieca' }));
    expect(setting('appearance.figure')).toBe('feminine');
    expect(screen.getByRole('radio', { name: 'Kobieca' })).toBeChecked();
  });
});

describe('haptics and motion', () => {
  it('offer only what the modules can do', async () => {
    const { turn, setting } = await show(setUp(), <MotionScreen />);
    expect(byName('Nowy rekord')).toHaveLength(1);
    expect(byName('Koniec przerwy')).toHaveLength(0);
    await turn('restTimer', true);
    expect(byName('Koniec przerwy')).toHaveLength(1);
    await turn('records', false);
    expect(byName('Nowy rekord')).toHaveLength(0);
    expect(byName('Efekt przy rekordzie')).toHaveLength(0);
    await choose('Animacje', 'calm');
    expect(setting('motion.animations')).toBe('calm');
  });
});

describe('modules', () => {
  it('are switched one by one', async () => {
    const { modules } = await show(setUp(), <ModulesScreen />);
    await toggle('Timer przerwy', true);
    expect(modules.isActive('restTimer')).toBe(true);
    await toggle('Talerze na sztangę', true);
    await toggle('Superserie i obwody', true);
    await toggle('Wpis głosem', true);
    expect(screen.queryByText('Do włączenia · w trakcie treningu')).toBeNull();
    await toggle('Rekordy i odznaki', false);
    expect(screen.getByText('Do włączenia · postępy')).toBeTruthy();
  });

  it('only finished ones are there', async () => {
    await show(setUp(), <ModulesScreen />);
    expect(screen.queryByText('Waga z Apple Zdrowie')).toBeNull();
  });

  it('ask before a preset changes anything', async () => {
    await show(setUp(), <ModulesScreen />);
    expect(screen.getByRole('button', { name: 'Prosty, 4' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Wszystko, 16' })).toBeTruthy();
    await tap('Na siłownię, 10');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/settings/preset',
      params: { preset: 'gym' },
    });
  });

  it('a preset says what it switches', async () => {
    params({ preset: 'gym' });
    const { modules, turn } = await show(setUp(), <PresetSheet />);
    expect(
      screen.getByText(
        'Włączy: Timer przerwy, Superserie i obwody, Talerze na sztangę, Szacowany maks, Inteligentny plan, Notatka do treningu.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/^Wyłączy/)).toBeNull();
    await tap('Zastosuj');
    expect(modules.isActive('restTimer')).toBe(true);
    await turn('restTimer', false);
  });

  it('the other way round as well', async () => {
    params({ preset: 'simple' });
    const { modules } = await show(setUp(), <PresetSheet />, { 'modules.restTimer': true });
    expect(screen.getByText('Wyłączy: Timer przerwy.')).toBeTruthy();
    await tap('Zastosuj');
    expect(modules.isActive('restTimer')).toBe(false);
  });

  it('have a screen with their own settings, while they are on', async () => {
    params({ id: 'restTimer' });
    const { modules } = await show(setUp(), <ModuleScreen />);
    expect(screen.queryByText('Domyślna przerwa')).toBeNull();
    await tap('Włącz moduł');
    expect(modules.isActive('restTimer')).toBe(true);
    expect(screen.getByText('Domyślna przerwa')).toBeTruthy();
    await tap('Wyłącz moduł');
    expect(modules.isActive('restTimer')).toBe(false);
  });

  it('ask the system before the end of a rest may ring, and stay off when it refuses', async () => {
    params({ id: 'restTimer' });
    const { setting, notifier } = await show(setUp(), <ModuleScreen />);
    await tap('Włącz moduł');
    notifier.ask.mockResolvedValueOnce(false);
    await toggle('Powiadomienie o końcu przerwy', true);
    expect(setting('training.restNotification')).not.toBe(true);
    expect(screen.getByText(/wyłączone w Ustawieniach/)).toBeTruthy();
    await toggle('Powiadomienie o końcu przerwy', true);
    expect(setting('training.restNotification')).toBe(true);
  });

  it.each([
    ['records', 'Efekt przy rekordzie', 'W Historii'],
    ['quickRepeat', 'Pierwsza seria', 'W treningu'],
    ['machineSetting', null, 'W treningu'],
  ])('%s', async (id, own, place) => {
    params({ id });
    await show(setUp(), <ModuleScreen />);
    expect(screen.getByText(place)).toBeTruthy();
    expect(byName('Efekt przy rekordzie').length + byName('Pierwsza seria').length).toBe(
      own ? 1 : 0,
    );
  });

  it('one that is not finished has no screen', async () => {
    params({ id: 'healthWeight' });
    await show(setUp(), <ModuleScreen />);
    expect(screen.queryByText('Włącz moduł')).toBeNull();
  });
});

describe('the simple layout', () => {
  it('comes back only after asking', async () => {
    const saved = { 'modules.restTimer': true, 'summary.sections': 'week,-records' };
    const { modules, setting } = await show(setUp(), <ResetSheet />, saved);
    await tap('Zostaw');
    expect(modules.isActive('restTimer')).toBe(true);
    await tap('Przywróć prosty układ');
    expect(modules.isActive('restTimer')).toBe(false);
    expect(setting('summary.sections')).toBe('');
    expect(router.back).toHaveBeenCalledTimes(2);
  });
});

describe('help', () => {
  it('answers on request', async () => {
    await show(setUp(), <HelpScreen />);
    expect(screen.queryByText(/kopia na koncie uzupełnia się/)).toBeNull();
    await tap('Czy Forma działa bez internetu?');
    expect(screen.getByText(/kopia na koncie uzupełnia się/)).toBeTruthy();
  });
});
