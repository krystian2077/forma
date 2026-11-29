/** The core knows the names of modules, never the modules themselves (docs/17 §2.4). */
export const MODULE_IDS = [
  'quickRepeat',
  'machineSetting',
  'restTimer',
  'supersets',
  'plates',
  'voice',
  'records',
  'estimatedMax',
  'balance',
  'smartPlan',
  'workoutNote',
  'monthSummary',
  'supplements',
  'body',
  'healthWeight',
  'watch',
  'watchSolo',
  'recipes',
  'planSharing',
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];
