import type { TableName } from '@forma/api';

import * as account from './schema/account';
import * as plan from './schema/plan';
import * as training from './schema/training';
import * as wellbeing from './schema/wellbeing';

export const syncedTables = {
  profile: account.profile,
  settings: account.settings,
  screen_layouts: account.screenLayouts,
  exercises: account.exercises,
  user_exercise_prefs: account.userExercisePrefs,
  plans: plan.plans,
  plan_days: plan.planDays,
  plan_items: plan.planItems,
  proposals: plan.proposals,
  sessions: training.sessions,
  session_exercises: training.sessionExercises,
  sets: training.sets,
  records: training.records,
  badges: training.badges,
  body_measurements: wellbeing.bodyMeasurements,
  supplements: wellbeing.supplements,
  supplement_logs: wellbeing.supplementLogs,
  recipes: wellbeing.recipes,
  reminders: wellbeing.reminders,
} as const satisfies Record<TableName, unknown>;
