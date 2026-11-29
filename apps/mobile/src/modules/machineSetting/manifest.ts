import type { ModuleManifest } from '../contract/ModuleManifest';
import { MachineSettingLine } from './MachineSetting';

export const machineSetting: ModuleManifest = {
  id: 'machineSetting',
  icon: 'slider.horizontal.3',
  section: 'during',
  isOnByDefault: true,
  presets: ['simple', 'gym', 'all'],
  stage: 'mvp',
  slots: { 'workout.belowHeader': MachineSettingLine },
};
