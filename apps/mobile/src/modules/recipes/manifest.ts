import type { ModuleManifest } from '../contract/ModuleManifest';

export const recipes: ModuleManifest = {
  id: 'recipes',
  icon: 'fork.knife',
  section: 'body',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'stage3',
};
