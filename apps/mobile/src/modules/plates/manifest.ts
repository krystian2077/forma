import type { ModuleManifest } from '../contract/ModuleManifest';

export const plates: ModuleManifest = {
  id: 'plates',
  icon: 'circle.circle',
  section: 'during',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'stage2',
};
