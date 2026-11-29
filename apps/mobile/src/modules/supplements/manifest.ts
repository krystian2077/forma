import type { ModuleManifest } from '../contract/ModuleManifest';

export const supplements: ModuleManifest = {
  id: 'supplements',
  icon: 'pills.fill',
  section: 'body',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'stage2',
  permissions: ['notifications'],
};
