import type { ModuleManifest } from '../contract/ModuleManifest';

export const records: ModuleManifest = {
  id: 'records',
  icon: 'trophy.fill',
  section: 'progress',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'mvp',
};
