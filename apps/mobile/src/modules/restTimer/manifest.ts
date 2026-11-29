import type { ModuleManifest } from '../contract/ModuleManifest';
import { RestOverlay } from './RestOverlay';

export const restTimer: ModuleManifest = {
  id: 'restTimer',
  icon: 'timer',
  section: 'during',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'mvp',
  permissions: ['notifications'],
  slots: { 'workout.overlay': RestOverlay },
};
