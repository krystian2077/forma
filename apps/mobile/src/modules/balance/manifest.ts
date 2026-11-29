import type { ModuleManifest } from '../contract/ModuleManifest';

export const balance: ModuleManifest = {
  id: 'balance',
  icon: 'chart.bar.fill',
  section: 'progress',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'stage2',
};
