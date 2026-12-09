import { MODULE_IDS, type ModuleId } from '@/core/domain/ModuleId';
import pl from '@/platform/i18n/pl.json';

import type { ModuleManifest, Stage } from './contract/ModuleManifest';
import { Modules } from './contract/Modules';
import { MANIFESTS, RELEASED_STAGES } from './registry';

const ALL_STAGES: readonly Stage[] = ['mvp', 'stage2', 'stage3'];

function setUp(
  released: readonly Stage[] = ALL_STAGES,
  manifests: readonly ModuleManifest[] = MANIFESTS,
) {
  const values = new Map<string, boolean>();
  const flags = {
    getFlag: (key: string) => values.get(key),
    setFlag: (key: string, value: boolean) => void values.set(key, value),
  };
  const modules = new Modules({ manifests, released, flags });
  const active = () => MODULE_IDS.filter((id) => modules.isActive(id));
  return { modules, values, active };
}

const manifest = (id: ModuleId, changes: Partial<ModuleManifest> = {}): ModuleManifest => ({
  id,
  icon: 'star',
  section: 'during',
  isOnByDefault: true,
  presets: ['all'],
  stage: 'mvp',
  ...changes,
});

describe('the registry of modules', () => {
  it('has all 19 once, in the order of docs/06', () => {
    expect(MANIFESTS.map(({ id }) => id)).toEqual([...MODULE_IDS]);
    expect(MANIFESTS).toHaveLength(19);
  });

  it('has a name and a description of each', () => {
    const texts: Record<string, { name: string; description: string }> = pl.modules;
    expect(Object.keys(texts).sort()).toEqual([...MODULE_IDS].sort());
    for (const { name, description } of Object.values(texts)) {
      expect(name && description).toBeTruthy();
    }
  });

  it('starts new people with the simple set', () => {
    const { modules, active } = setUp();
    expect(modules.currentPreset()).toBe('simple');
    expect(active()).toEqual(['quickRepeat', 'machineSetting', 'records', 'balance', 'watch']);
  });
});

describe('presets', () => {
  it.each([
    ['simple', 5],
    ['gym', 11],
    ['all', 19],
  ] as const)('%s turns on %s modules', (preset, count) => {
    const { modules, active } = setUp();
    modules.applyPreset(preset);
    expect(active()).toHaveLength(count);
    expect(modules.currentPreset()).toBe(preset);
  });

  it('go from the biggest back to the smallest', () => {
    const { modules, active } = setUp();
    modules.applyPreset('all');
    modules.applyPreset('simple');
    expect(active()).toHaveLength(5);
  });

  it('recognize an arrangement of the person', () => {
    const { modules } = setUp();
    modules.setOn('voice', true);
    expect(modules.currentPreset()).toBeNull();
  });
});

describe('a module', () => {
  it('that is not released is neither listed nor active, but its switch is kept', () => {
    const { modules, values, active } = setUp(RELEASED_STAGES);
    modules.applyPreset('all');
    expect(modules.available().map(({ id }) => id)).toEqual(active());
    expect(active()).toEqual([
      'quickRepeat',
      'machineSetting',
      'restTimer',
      'supersets',
      'plates',
      'voice',
      'records',
      'estimatedMax',
      'balance',
      'smartPlan',
      'workoutNote',
      'monthSummary',
      'supplements',
      'body',
      'healthWeight',
      'recipes',
      'planSharing',
    ]);
    expect(values.get('modules.watch')).toBeUndefined();
  });

  it('that is not released does not decide which preset it is', () => {
    const { modules } = setUp(RELEASED_STAGES);
    modules.applyPreset('gym');
    expect(modules.currentPreset()).toBe('gym');
    expect(modules.presets()).toEqual(['simple', 'gym', 'all']);
    expect(modules.changesOf('simple')).toEqual({
      on: [],
      off: ['restTimer', 'supersets', 'plates', 'estimatedMax', 'smartPlan', 'workoutNote'],
    });
  });

  it('is kept under the key from docs/06', () => {
    const { modules, values } = setUp();
    modules.setOn('restTimer', true);
    expect([...values]).toEqual([['modules.restTimer', true]]);
  });

  it('turns on what it stands on', () => {
    const { modules } = setUp();
    modules.setOn('watch', false);
    modules.setOn('watchSolo', true);
    expect(modules.isActive('watch')).toBe(true);
    expect(modules.isActive('watchSolo')).toBe(true);
  });

  it('rests while what it stands on is off and comes back with it', () => {
    const { modules } = setUp();
    modules.setOn('watchSolo', true);
    modules.setOn('watch', false);
    expect(modules.isActive('watchSolo')).toBe(false);
    modules.setOn('watch', true);
    expect(modules.isActive('watchSolo')).toBe(true);
  });

  it('cannot be switched when it is not registered', () => {
    const { modules } = setUp(ALL_STAGES, []);
    expect(() => modules.setOn('voice', true)).toThrow();
    expect(modules.isActive('voice')).toBe(false);
  });
});

describe('slots', () => {
  const First = () => null;
  const Second = () => null;
  const manifests = [
    manifest('records', { slots: { 'summary.records': First } }),
    manifest('balance', { slots: { 'summary.records': Second, 'tabbar.tabs': Second } }),
    manifest('voice', { slots: { 'summary.records': First }, stage: 'stage2' }),
  ];

  it('show what active modules add, in the order of the registry', () => {
    const { modules } = setUp(['mvp'], manifests);
    expect(modules.contributions('summary.records')).toEqual([
      { id: 'records', Component: First },
      { id: 'balance', Component: Second },
    ]);
    expect(modules.contributions('settings.moduleScreens')).toEqual([]);
  });

  it('show nothing of a module that is off', () => {
    const { modules } = setUp(['mvp'], manifests);
    modules.setOn('records', false);
    expect(modules.contributions('summary.records')).toEqual([
      { id: 'balance', Component: Second },
    ]);
  });
});

describe('lines of the day', () => {
  const Line = () => null;
  const manifests = [
    manifest('records', { line: { order: 5, Line } }),
    manifest('supplements', { line: { order: 4, Line } }),
    manifest('balance'),
  ];

  it('come in their own order, only of modules that are on', () => {
    const { modules } = setUp(['mvp'], manifests);
    expect(modules.lines().map(({ id }) => id)).toEqual(['supplements', 'records']);
    modules.setOn('supplements', false);
    expect(modules.lines().map(({ id }) => id)).toEqual(['records']);
  });
});
