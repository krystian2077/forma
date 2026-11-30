import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { createSqliteLibrary } from './sqliteContentStore';
import { createOwnExercises } from './sqliteOwnExercises';

function setUp() {
  const { local } = createLocalDatabase();
  let count = 0;
  const own = createOwnExercises({
    local,
    ids: { next: () => `own-${(count += 1)}` },
    now: () => 5,
  });
  return { own, library: createSqliteLibrary(local).exercises };
}

const thrust = {
  name: ' Hip thrust na smithie ',
  equipment: 'smith',
  main: ['glutes'],
  helping: ['glutes', 'hamstrings'],
  isUnilateral: false,
  setType: 'weight_reps',
} as const;

describe('an exercise of one’s own', () => {
  it('is in the library at once', () => {
    const { own, library } = setUp();
    const heard = jest.fn();
    library.subscribe(heard);
    expect(library.all()).toEqual([]);
    const id = own.add(thrust);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(library.all()).toMatchObject([
      {
        id,
        namePl: 'Hip thrust na smithie',
        isOwn: true,
        primaryMuscles: ['glutes'],
        secondaryMuscles: ['hamstrings'],
        setType: 'weight_reps',
      },
    ]);
    expect(library.substitutesOf(id)).toEqual([]);
  });

  it('once removed can only be found by what points at it', () => {
    const { own, library } = setUp();
    const id = own.add(thrust);
    own.remove(id);
    expect(library.all()).toEqual([]);
    expect(library.find(id)?.namePl).toBe('Hip thrust na smithie');
  });
});
