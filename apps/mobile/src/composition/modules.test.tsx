import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import {
  createMemorySettingsRepository,
  SettingsProvider,
  SettingsStore,
} from '@/features/settings';
import type { ModuleManifest } from '@/modules/contract/ModuleManifest';
import { Modules } from '@/modules/contract/Modules';

import { ModuleGate, ModulesProvider, Slot } from './modules';

const records: ModuleManifest = {
  id: 'records',
  icon: 'trophy',
  section: 'progress',
  isOnByDefault: true,
  presets: ['simple'],
  stage: 'mvp',
  slots: { 'summary.records': () => <Text>from the slot</Text> },
};

async function setUp() {
  const repository = createMemorySettingsRepository({ 'records.data': 'kept' });
  const store = new SettingsStore(repository);
  const modules = new Modules({ manifests: [records], released: ['mvp'], flags: store });
  await render(
    <SettingsProvider store={store}>
      <ModulesProvider modules={modules}>
        <ModuleGate id="records">
          <Text>behind the gate</Text>
        </ModuleGate>
        <Slot name="summary.records" />
        <Slot name="settings.moduleScreens" />
      </ModulesProvider>
    </SettingsProvider>,
  );
  const turn = (isOn: boolean) => act(async () => modules.setOn('records', isOn));
  return { repository, turn };
}

describe('a module on a screen', () => {
  it('appears in its slot and behind its gate', async () => {
    await setUp();
    expect(screen.getByText('from the slot')).toBeTruthy();
    expect(screen.getByText('behind the gate')).toBeTruthy();
  });

  it('disappears completely when turned off, its data stay, and it comes back', async () => {
    const { repository, turn } = await setUp();
    await turn(false);
    expect(screen.queryByText('from the slot')).toBeNull();
    expect(screen.queryByText('behind the gate')).toBeNull();
    expect(repository.readAll().get('records.data')).toBe('kept');
    await turn(true);
    expect(screen.getByText('from the slot')).toBeTruthy();
  });
});
