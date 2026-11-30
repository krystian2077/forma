import type { ModuleManifest } from '../contract/ModuleManifest';
import { supplementsCard } from './supplementsCard';

export const supplements: ModuleManifest = {
  id: 'supplements',
  icon: 'pills.fill',
  section: 'body',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'mvp',
  cards: [supplementsCard],
  permissions: ['notifications'],
};
