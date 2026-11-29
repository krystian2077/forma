import type { ModuleManifest } from '../contract/ModuleManifest';

export const machineSetting: ModuleManifest = {
  id: 'machineSetting',
  icon: 'slider.horizontal.3',
  section: 'during',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'mvp',
};
