import type { Payload } from '@forma/api';

import type { IdGenerator } from '@/core/application/IdGenerator';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';

import type { OwnExercises } from '../application/ownExercises';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
  readonly now: () => number;
}

export const createOwnExercises = ({ local, ids, now }: Dependencies): OwnExercises => ({
  add({ name, equipment, main, helping, isUnilateral, setType }) {
    const id = ids.next();
    local.save('exercises', id, {
      created_at: now(),
      name: name.trim(),
      equipment: equipment as Payload<'exercises'>['equipment'],
      primary_muscles: [...main],
      secondary_muscles: helping.filter((muscle) => !main.includes(muscle)),
      unilateral: isUnilateral,
      default_set_type: setType,
    });
    return id;
  },
  remove: (id) => local.remove('exercises', id),
});
