import type { ModuleManifest } from '../contract/ModuleManifest';

export const restTimer: ModuleManifest = {
  id: 'restTimer',
  icon: 'timer',
  section: 'during',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'mvp',
  permissions: ['notifications'],
};
