import type { ModuleManifest } from '../contract/ModuleManifest';
import { maxCard } from './maxCard';

export const estimatedMax: ModuleManifest = {
  id: 'estimatedMax',
  icon: 'chart.line.uptrend.xyaxis',
  section: 'progress',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'mvp',
  cards: [maxCard],
};
