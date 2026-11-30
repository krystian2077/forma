import type { ModuleManifest } from '../contract/ModuleManifest';
import { PlatesLine } from './PlatesLine';

export const plates: ModuleManifest = {
  id: 'plates',
  icon: 'circle.circle',
  section: 'during',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'mvp',
  slots: { 'workout.belowHeader': PlatesLine },
};
