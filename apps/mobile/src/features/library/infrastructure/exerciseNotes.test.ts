import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';
import { naturalId } from '@/platform/ids/ids';

import { createExerciseNotes } from './exerciseNotes';

jest.mock('expo-crypto', () => ({}));

const userId = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';
const row = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b22';

function setUp() {
  const phone = createLocalDatabase();
  const notes = createExerciseNotes({
    local: phone.local,
    userId,
    clock: { now: () => new Date(1_000) },
  });
  return { ...phone, notes };
}

describe('the notes about machines', () => {
  it('are empty at first', () => expect(setUp().notes.get(row)).toBe(''));

  it('are kept, trimmed, under the id of every phone', () => {
    const { notes, db } = setUp();
    notes.set(row, '  Siedzisko 4 ');
    expect(notes.get(row)).toBe('Siedzisko 4');
    expect(db.select().from(outbox).all()).toMatchObject([
      {
        id: naturalId(userId, 'user_exercise_prefs', row),
        payload: { machine_note: 'Siedzisko 4' },
      },
    ]);
  });

  it('do not touch other preferences', () => {
    const { notes, local, db } = setUp();
    const id = naturalId(userId, 'user_exercise_prefs', row);
    local.save('user_exercise_prefs', id, {
      created_at: 5,
      exercise_id: row,
      pinned: true,
      preferred_substitute_id: 'other',
    });
    notes.set(row, 'Siedzisko 4');
    expect(db.select().from(outbox).all()[0]?.payload).toMatchObject({
      created_at: 5,
      pinned: true,
      preferred_substitute_id: 'other',
    });
  });

  it('can be emptied', () => {
    const { notes } = setUp();
    notes.set(row, 'Siedzisko 4');
    notes.set(row, '  ');
    expect(notes.get(row)).toBe('');
  });

  it('tell about changes, and only about theirs', () => {
    const { notes, local } = setUp();
    const heard = jest.fn();
    const stop = notes.subscribe(heard);
    notes.set(row, 'a');
    local.save('settings', 's', { created_at: 1, key: 'k', value: 1 });
    stop();
    notes.set(row, 'b');
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
