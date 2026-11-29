import { and, eq, isNull } from 'drizzle-orm';

import type { Clock } from '@/core/application/Clock';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { userExercisePrefs } from '@/platform/db/schema/account';
import { naturalId } from '@/platform/ids/ids';

import type { ExerciseNotes } from '../application/ports';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly userId: string;
  readonly clock: Clock;
}

export function createExerciseNotes({ local, userId, clock }: Dependencies): ExerciseNotes {
  const idOf = (exerciseId: string) => naturalId(userId, 'user_exercise_prefs', exerciseId);
  const rowOf = (exerciseId: string) =>
    local.db
      .select()
      .from(userExercisePrefs)
      .where(and(eq(userExercisePrefs.id, idOf(exerciseId)), isNull(userExercisePrefs.deleted_at)))
      .get();

  return {
    get: (exerciseId) => rowOf(exerciseId)?.machine_note ?? '',
    set(exerciseId, note) {
      const row = rowOf(exerciseId);
      local.save('user_exercise_prefs', idOf(exerciseId), {
        created_at: row?.created_at ?? clock.now().getTime(),
        exercise_id: exerciseId,
        machine_note: note.trim() || null,
        pinned: row?.pinned ?? false,
        preferred_substitute_id: row?.preferred_substitute_id ?? null,
      });
    },
    subscribe: (listener) =>
      local.subscribe((tables) => {
        if (tables.has('user_exercise_prefs')) listener();
      }),
  };
}
