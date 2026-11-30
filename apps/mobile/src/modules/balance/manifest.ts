import type { ModuleManifest } from '../contract/ModuleManifest';
import { balanceCard } from './balanceCard';

export const balance: ModuleManifest = {
  id: 'balance',
  icon: 'chart.bar.fill',
  section: 'progress',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'mvp',
  cards: [balanceCard],
};
