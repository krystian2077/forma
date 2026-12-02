import type { ModuleManifest } from '../contract/ModuleManifest';
import { supplementsCard } from './supplementsCard';

import { SupplementsLine } from './SupplementsLine';

export const supplements: ModuleManifest = {
  id: 'supplements',
  icon: 'pills.fill',
  section: 'body',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'mvp',
  cards: [supplementsCard],
  permissions: ['notifications'],
  line: { order: 4, Line: SupplementsLine },
};
