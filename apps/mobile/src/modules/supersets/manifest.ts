import type { ModuleManifest } from '../contract/ModuleManifest';

export const supersets: ModuleManifest = {
  id: 'supersets',
  icon: 'arrow.triangle.2.circlepath',
  section: 'during',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'stage2',
};
