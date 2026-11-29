import type { ModuleManifest } from '../contract/ModuleManifest';
import { SummaryBadges, SummaryRecords } from './SummaryRecords';

export const records: ModuleManifest = {
  id: 'records',
  icon: 'trophy.fill',
  section: 'progress',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'mvp',
  slots: { 'summary.records': SummaryRecords, 'summary.badges': SummaryBadges },
};
