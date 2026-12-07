import type { ModuleManifest } from '../contract/ModuleManifest';
import { ShareRow } from './ShareRow';

export const planSharing: ModuleManifest = {
  id: 'planSharing',
  icon: 'square.and.arrow.up',
  section: 'sharing',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'mvp',
  slots: { 'plan.end': ShareRow },
};
