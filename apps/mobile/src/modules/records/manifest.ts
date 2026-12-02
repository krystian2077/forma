import type { ModuleManifest } from '../contract/ModuleManifest';
import { recordCards } from './recordCards';
import { SummaryBadges, SummaryRecords } from './SummaryRecords';

import { RecordLine } from './RecordLine';

export const records: ModuleManifest = {
  id: 'records',
  icon: 'trophy.fill',
  section: 'progress',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'mvp',
  cards: recordCards,
  slots: { 'summary.records': SummaryRecords, 'summary.badges': SummaryBadges },
  line: { order: 5, Line: RecordLine },
};
