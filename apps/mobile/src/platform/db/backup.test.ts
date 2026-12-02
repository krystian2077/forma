import { backupOf, parseBackup, restore } from './backup';
import { createLocalDatabase } from './testing/createTestDatabase';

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
  local.save('sessions', 's1', SESSION);
  local.save('sessions', 'gone', SESSION);
  local.remove('sessions', 'gone');
  local.save('settings', 'accent', { created_at: 1, key: 'appearance.accent', value: 'pink' });
  return local;
}

it('keeps what is there and not what was removed', () => {
  const text = backupOf(phoneWithAWorkout(), 5);
  const backup = parseBackup(text);
  expect(backup?.createdAt).toBe(5);
  expect(backup?.tables.sessions?.map(({ id }) => id)).toEqual(['s1']);
});

it('brings it back to an empty phone, once, and leaves settings of the other account', () => {
  const backup = parseBackup(backupOf(phoneWithAWorkout(), 5));
  if (!backup) throw new Error('a backup');
  const { local } = createLocalDatabase();
  expect(restore(local, backup)).toEqual({ sessions: 1, rows: 1 });
  expect(restore(local, backup)).toEqual({ sessions: 0, rows: 0 });
  expect(backupOf(local, 6)).toContain('"s1"');
  expect(backupOf(local, 6)).not.toContain('appearance.accent');
});

it('never overwrites what the phone has', () => {
  const backup = parseBackup(backupOf(phoneWithAWorkout(), 5));
  if (!backup) throw new Error('a backup');
  const { local } = createLocalDatabase();
  local.save('sessions', 's1', { ...SESSION, name_snapshot: 'Nogi' });
  restore(local, backup);
  expect(backupOf(local, 6)).toContain('Nogi');
  expect(backupOf(local, 6)).not.toContain('Góra');
});

it('leaves out a workout still running, with its exercises and sets', () => {
  const local = phoneWithAWorkout();
  local.save('sessions', 'now', { ...SESSION, status: 'active', ended_at: null });
  local.save('session_exercises', 'se', {
    created_at: 1,
    session_id: 'now',
    exercise_id: 'squat',
    position: 0,
    plan_item_id: null,
    skipped: false,
    swapped_from_id: null,
    superset_group: null,
    set_type: 'weight_reps',
  });
  const backup = parseBackup(backupOf(local, 5));
  expect(backup?.tables.sessions?.map(({ id }) => id)).toEqual(['s1']);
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
    tables: { sessions: [{ id: 'broken' }, 7], future_things: [{ id: 'x' }] },
  });
  const backup = parseBackup(text);
  if (!backup) throw new Error('a backup');
  const { local } = createLocalDatabase();
  expect(restore(local, backup)).toEqual({ sessions: 0, rows: 0 });
});
