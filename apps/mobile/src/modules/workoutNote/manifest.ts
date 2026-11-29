import type { ModuleManifest } from '../contract/ModuleManifest';

export const workoutNote: ModuleManifest = {
  id: 'workoutNote',
  icon: 'note.text',
  section: 'progress',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'stage2',
};
