import type { ModuleManifest } from '../contract/ModuleManifest';
import { QuickRepeatButton } from './QuickRepeatButton';

export const quickRepeat: ModuleManifest = {
  id: 'quickRepeat',
  icon: 'arrow.counterclockwise',
  section: 'during',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'mvp',
  slots: { 'workout.keypadShortcut': QuickRepeatButton },
};
