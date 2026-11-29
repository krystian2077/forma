import type { ModuleManifest } from '../contract/ModuleManifest';

export const watch: ModuleManifest = {
  id: 'watch',
  icon: 'applewatch',
  section: 'body',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'stage2',
  permissions: ['health'],
};
