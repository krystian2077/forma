import { MicButton, VoicePanel } from '@/features/voice';

import type { ModuleManifest } from '../contract/ModuleManifest';

export const voice: ModuleManifest = {
  id: 'voice',
  icon: 'mic.fill',
  section: 'during',
  isOnByDefault: false,
  presets: ['all'],
  stage: 'mvp',
  permissions: ['microphone', 'speech'],
  slots: { 'workout.keypadShortcut': MicButton, 'workout.overlay': VoicePanel },
};
