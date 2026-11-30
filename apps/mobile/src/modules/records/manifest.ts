import type { ModuleManifest } from '../contract/ModuleManifest';
import { recordCards } from './recordCards';
import { SummaryBadges, SummaryRecords } from './SummaryRecords';

export const records: ModuleManifest = {
  id: 'records',
  icon: 'trophy.fill',
  section: 'progress',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'mvp',
  cards: recordCards,
  slots: { 'summary.records': SummaryRecords, 'summary.badges': SummaryBadges },
};
