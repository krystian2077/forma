import type { ModuleManifest } from '../contract/ModuleManifest';

export const watchSolo: ModuleManifest = {
  id: 'watchSolo',
  icon: 'applewatch.radiowaves.left.and.right',
  section: 'body',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'stage3',
  requires: ['watch'],
};
