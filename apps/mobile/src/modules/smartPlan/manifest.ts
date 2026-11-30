import type { ModuleManifest } from '../contract/ModuleManifest';
import { proposalsCard } from './proposalsCard';

export const smartPlan: ModuleManifest = {
  id: 'smartPlan',
  icon: 'sparkles',
  section: 'progress',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'mvp',
  cards: [proposalsCard],
};
