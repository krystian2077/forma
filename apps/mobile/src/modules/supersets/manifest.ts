import type { ModuleManifest } from '../contract/ModuleManifest';
import { SupersetStrip } from './SupersetStrip';

export const supersets: ModuleManifest = {
  id: 'supersets',
  icon: 'arrow.triangle.2.circlepath',
  section: 'during',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'mvp',
  slots: { 'workout.belowHeader': SupersetStrip },
};
