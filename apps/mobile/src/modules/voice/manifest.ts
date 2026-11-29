import type { ModuleManifest } from '../contract/ModuleManifest';

export const voice: ModuleManifest = {
  id: 'voice',
  icon: 'mic.fill',
  section: 'during',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'stage2',
  permissions: ['microphone', 'speech'],
};
