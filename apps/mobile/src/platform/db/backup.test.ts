import { backupOf, LARGEST_BACKUP, parseBackup, restore } from './backup';
import { bodyMeasurements } from './schema/wellbeing';
import { createLocalDatabase } from './testing/createTestDatabase';

const S1 = '00000000-0000-7000-8000-000000000001';
const GONE = '00000000-0000-7000-8000-000000000002';
const NOW = '00000000-0000-7000-8000-000000000003';
const SE = '00000000-0000-7000-8000-000000000004';

const SESSION = {
  created_at: 1,
  plan_day_id: null,
  local_date: '2026-11-30',
  started_at: 1,
  ended_at: 2,
  duration_s: 1,
  status: 'finished',
  name_snapshot: 'Góra',
  total_volume_g: 0,
  total_sets: 0,
  note: null,
  source: 'phone',
  recovery_adjustment: null,
} as const;

function phoneWithAWorkout() {
  const { local } = createLocalDatabase();
  local.save('sessions', S1, SESSION);
  local.save('sessions', GONE, SESSION);
  local.remove('sessions', GONE);
  local.save('settings', 'accent', { created_at: 1, key: 'appearance.accent', value: 'pink' });
  return local;
}

it('keeps what is there and not what was removed', () => {
  const text = backupOf(phoneWithAWorkout(), 5);
  const backup = parseBackup(text);
  expect(backup?.createdAt).toBe(5);
  expect(backup?.tables.sessions?.map(({ id }) => id)).toEqual([S1]);
});

it('brings it back to an empty phone, once, and leaves settings of the other account', () => {
  const backup = parseBackup(backupOf(phoneWithAWorkout(), 5));
  if (!backup) throw new Error('a backup');
  const { local } = createLocalDatabase();
  expect(restore(local, backup)).toEqual({ sessions: 1, rows: 1 });
  expect(restore(local, backup)).toEqual({ sessions: 0, rows: 0 });
  expect(backupOf(local, 6)).toContain(S1);
  expect(backupOf(local, 6)).not.toContain('appearance.accent');
});

it('never overwrites what the phone has', () => {
  const backup = parseBackup(backupOf(phoneWithAWorkout(), 5));
  if (!backup) throw new Error('a backup');
  const { local } = createLocalDatabase();
  local.save('sessions', S1, { ...SESSION, name_snapshot: 'Nogi' });
  restore(local, backup);
  expect(backupOf(local, 6)).toContain('Nogi');
  expect(backupOf(local, 6)).not.toContain('Góra');
});

it('leaves out a workout still running, with its exercises and sets', () => {
  const local = phoneWithAWorkout();
  local.save('sessions', NOW, { ...SESSION, status: 'active', ended_at: null });
  local.save('session_exercises', SE, {
    created_at: 1,
    session_id: NOW,
    exercise_id: 'squat',
    position: 0,
    plan_item_id: null,
    skipped: false,
    swapped_from_id: null,
    superset_group: null,
    set_type: 'weight_reps',
  });
  const backup = parseBackup(backupOf(local, 5));
  expect(backup?.tables.sessions?.map(({ id }) => id)).toEqual([S1]);
  expect(backup?.tables.session_exercises).toEqual([]);
});

it.each([
  ['not JSON', 'hello'],
  ['another file', '{"format":"other","version":1,"createdAt":1,"tables":{}}'],
  ['a newer version', '{"format":"forma-backup","version":2,"createdAt":1,"tables":{}}'],
])('refuses %s', (_name, text) => {
  expect(parseBackup(text)).toBeNull();
});

it('skips what this version cannot store, and tables it does not know', () => {
  const text = JSON.stringify({
    format: 'forma-backup',
    version: 1,
    createdAt: 1,
    tables: { sessions: [{ id: 'broken' }, { id: S1 }, 7], future_things: [{ id: 'x' }] },
  });
  const backup = parseBackup(text);
  if (!backup) throw new Error('a backup');
  const { local } = createLocalDatabase();
  expect(restore(local, backup)).toEqual({ sessions: 0, rows: 0 });
});

it('leaves Apple Health out of the file and a file too big out of the phone', () => {
  const local = phoneWithAWorkout();
  const day = {
    created_at: 1,
    date: '2026-12-01',
    weight_g: 70_000,
    waist_mm: null,
    source: 'manual',
  } as const;
  local.save('body_measurements', SE, day);
  local.db
    .insert(bodyMeasurements)
    .values({ ...day, id: GONE, source: 'health_local', updated_at: 1, version: 0 })
    .run();
  const backup = parseBackup(backupOf(local, 5));
  expect(backup?.tables.body_measurements?.map(({ id }) => id)).toEqual([SE]);
  expect(parseBackup('x'.repeat(LARGEST_BACKUP + 1))).toBeNull();
});
