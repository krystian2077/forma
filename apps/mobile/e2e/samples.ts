import type { Payload, TableName } from '@forma/api';
import { v4, v5 } from 'uuid';

import { naturalId } from '@/platform/ids/ids';

export const uuid = (): string => v4();

const NAMESPACE = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';
const fixed = (name: string): string => v5(name, NAMESPACE);
const exercise = fixed('exercise');
const day = '2026-11-29';

/** One record of every table, with the optional fields that are easy to get wrong. */
export const SAMPLES: { readonly [Table in TableName]: Payload<Table> } = {
  profile: {
    created_at: 1,
    display_name: 'Ada',
    height_mm: 1700,
    birth_year: 1990,
    goal: 'strength',
    weight_unit: 'kg',
    distance_unit: 'km',
    locale: 'system',
    onboarding_step: 'done',
  },
  settings: { created_at: 1, key: 'appearance.accent', value: 'pink' },
  screen_layouts: {
    created_at: 1,
    screen: 'home',
    cards: [{ type: 'streak', size: 'small', config: { weeks: 4 } }],
  },
  exercises: {
    created_at: 1,
    name: 'Wiosłowanie',
    equipment: 'cable',
    primary_muscles: ['lats'],
    secondary_muscles: ['biceps'],
    unilateral: false,
    default_set_type: 'weight_reps',
    note: null,
  },
  user_exercise_prefs: {
    created_at: 1,
    exercise_id: exercise,
    machine_note: 'Siedzisko 4',
    pinned: true,
  },
  plans: {
    created_at: 1,
    name: 'Plan',
    source: 'own',
    status: 'active',
    start_date: day,
    length_weeks: 8,
  },
  plan_days: {
    created_at: 1,
    plan_id: fixed('plans'),
    name: 'Góra',
    weekdays: [1, 3],
    position: 0,
  },
  plan_items: {
    created_at: 1,
    plan_day_id: fixed('plan_days'),
    exercise_id: exercise,
    position: 0,
    set_type: 'weight_reps',
    sets: 3,
    reps_min: 8,
    reps_max: 12,
    unilateral: false,
    warmup_sets: 0,
  },
  proposals: { created_at: 1, kind: 'progression', payload: { grams: 2500 }, status: 'open' },
  sessions: {
    created_at: 1,
    name_snapshot: 'Góra',
    local_date: day,
    started_at: 1,
    status: 'active',
    duration_s: 0,
    total_volume_g: 0,
    total_sets: 0,
    source: 'phone',
  },
  session_exercises: {
    created_at: 1,
    session_id: fixed('sessions'),
    exercise_id: exercise,
    position: 0,
    skipped: false,
    set_type: 'weight_reps',
  },
  sets: {
    created_at: 1,
    session_exercise_id: fixed('session_exercises'),
    position: 0,
    side: 'both',
    is_warmup: false,
    weight_g: 22_500,
    reps: 10,
    completed_at: 1,
  },
  records: {
    created_at: 1,
    exercise_id: exercise,
    kind: 'max_volume_session',
    value: 5_000_000_000,
    achieved_at: 1,
  },
  badges: { created_at: 1, kind: 'first_workout', achieved_at: 1 },
  body_measurements: { created_at: 1, date: day, weight_g: 60_000, source: 'manual' },
  supplements: {
    created_at: 1,
    name: 'Kreatyna',
    abbr: 'Cr',
    color: 'blue',
    dose_value: 5000,
    dose_unit: 'g',
    time_of_day: 'custom',
    time: '08:00',
    days: 'weekdays',
    weekdays: [1, 7],
    reminder: true,
    position: 0,
    archived: false,
  },
  supplement_logs: {
    created_at: 1,
    supplement_id: fixed('supplements'),
    date: day,
    taken_at: 1,
    skipped: false,
  },
  recipes: {
    created_at: 1,
    title: 'Owsianka',
    category: 'śniadanie',
    minutes: 10,
    servings: 1,
    ingredients: [{ name: 'płatki', qty: 80_000, unit: 'g' }],
    steps: [{ text: 'Gotuj', timer_s: 300 }],
    tags: ['szybkie'],
  },
  reminders: {
    created_at: 1,
    title: 'Trening',
    time: '18:00',
    weekdays: [1],
    enabled: true,
    kind: 'custom',
  },
};

/** The ids the server insists on; any UUID for the tables without a natural key. */
export function idOf(table: TableName, userId: string): string {
  if (table === 'profile') return userId;
  if (table === 'settings') return naturalId(userId, table, SAMPLES.settings.key);
  if (table === 'screen_layouts') return naturalId(userId, table, SAMPLES.screen_layouts.screen);
  if (table === 'user_exercise_prefs') return naturalId(userId, table, exercise);
  return fixed(table);
}
