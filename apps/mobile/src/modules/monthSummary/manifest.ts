import type { ModuleManifest } from '../contract/ModuleManifest';
import { monthCard } from './monthCard';

export const monthSummary: ModuleManifest = {
  id: 'monthSummary',
  icon: 'calendar',
  section: 'progress',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'mvp',
  cards: [monthCard],
};
