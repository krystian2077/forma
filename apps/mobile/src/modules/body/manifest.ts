import type { ModuleManifest } from '../contract/ModuleManifest';

export const body: ModuleManifest = {
  id: 'body',
  icon: 'figure.stand',
  section: 'body',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'stage3',
  permissions: ['camera', 'photos'],
};
