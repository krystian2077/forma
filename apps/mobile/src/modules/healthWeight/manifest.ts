import type { ModuleManifest } from '../contract/ModuleManifest';

export const healthWeight: ModuleManifest = {
  id: 'healthWeight',
  icon: 'scalemass.fill',
  section: 'body',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'stage3',
  permissions: ['health'],
};
