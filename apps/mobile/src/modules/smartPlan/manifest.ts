import type { ModuleManifest } from '../contract/ModuleManifest';

export const smartPlan: ModuleManifest = {
  id: 'smartPlan',
  icon: 'sparkles',
  section: 'progress',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'stage2',
};
