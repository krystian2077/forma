import { backgroundFor } from './appearance';
import { languageFor } from './language';
import { SETTINGS, valueOf, type SettingKey } from './registry';

describe('the registry of settings', () => {
  const keys = Object.keys(SETTINGS) as SettingKey[];

  it.each(keys)('%s has a key the server accepts and a default it accepts itself', (key) => {
    expect(key).toMatch(/^[a-z][A-Za-z0-9_.]{0,99}$/);
    expect(valueOf(key, SETTINGS[key].default)).toBe(SETTINGS[key].default);
  });

  it.each(keys)('%s falls back to its default for anything else', (key) => {
    for (const strange of [undefined, null, {}, [], 'nonsense', -1, 0.5, Number.NaN]) {
      expect(valueOf(key, strange)).toBe(SETTINGS[key].default);
    }
  });

  // docs/06 §2: the only things that are off until somebody turns them on.
  it('has exactly these switches off by default', () => {
    const off = keys.filter((key) => SETTINGS[key].default === false);
    expect(off).toEqual([
      'training.restNotification',
      'training.reserve',
      'training.lastResultAtSet',
      'training.nudge',
      'training.liveActivity',
      'haptics.workoutEnd',
      'sounds.enabled',
    ]);
  });

  it('keeps a valid choice', () => {
    expect(valueOf('appearance.accent', 'pink')).toBe('pink');
    expect(valueOf('training.restDefault', 0)).toBe(0);
    expect(valueOf('training.restDefault', 3600)).toBe(3600);
    expect(valueOf('training.restDefault', 3601)).toBe(-1);
    expect(valueOf('training.restDefault', -2)).toBe(-1);
    expect(valueOf('haptics.workoutEnd', true)).toBe(true);
  });
});

describe('the background', () => {
  it.each([
    ['dark', 'black', false, 'black'],
    ['dark', 'graphite', false, 'graphite'],
    ['light', 'graphite', true, 'light'],
    ['system', 'graphite', true, 'graphite'],
    ['system', 'graphite', false, 'light'],
  ] as const)('%s + %s, system dark %s: %s', (...row) => {
    const [mode, background, isSystemDark, expected] = row;
    expect(backgroundFor({ mode, background, isSystemDark })).toBe(expected);
  });
});

describe('the language', () => {
  it.each([
    [null, ['en'], 'pl'],
    ['pl', ['en'], 'pl'],
    ['en', ['pl'], 'en'],
    ['system', ['pl', 'en'], 'pl'],
    ['system', ['de', 'pl'], 'pl'],
    ['system', ['en'], 'en'],
    ['system', ['de', null], 'en'],
  ] as const)('chosen %s, phone %s: %s', (locale, system, expected) => {
    expect(languageFor(locale, system)).toBe(expected);
  });
});

describe('a list in the settings', () => {
  it.each([
    ['week,-time', true],
    ['', true],
    ['week', false],
    ['week,,time', false],
    ['week, time', false],
    [Array.from({ length: 50 }, () => 'abcd').join(','), false],
  ])('%s: %s', (stored, isAccepted) => {
    expect(valueOf('summary.sections', stored)).toBe(isAccepted ? stored : '');
  });
});
