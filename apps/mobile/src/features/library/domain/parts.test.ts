import { MUSCLES } from '@/core/domain/Muscle';

import type { Exercise } from './Exercise';
import { touchMuscle } from './muscleChoice';
import { groupsOf, partOf, PARTS } from './parts';

const exercise = (namePl: string, popularity: number, ...primaryMuscles: string[]) =>
  ({ namePl, popularity, primaryMuscles }) as unknown as Exercise;
const names = (groups: ReturnType<typeof groupsOf>) =>
  groups.map(({ part, exercises }) => `${part}: ${exercises.map(({ namePl }) => namePl).join()}`);

const squat = exercise('Przysiad', 90, 'quads', 'glutes');
const thrust = exercise('Hip thrust', 90, 'glutes');
const lunge = exercise('Łydki', 20, 'calves');
const own = exercise('Moje', 100);

describe('parts of the body', () => {
  it('every muscle belongs to one', () => {
    for (const muscle of MUSCLES) expect(PARTS).toContain(partOf({ primaryMuscles: [muscle] }));
    expect(partOf({ primaryMuscles: [] })).toBeNull();
  });

  it('group exercises by the main muscle, the most popular first', () => {
    expect(names(groupsOf([lunge, own, squat, thrust], null, 'popular'))).toEqual([
      'glutes: Hip thrust',
      'legs: Przysiad,Łydki',
      'null: Moje',
    ]);
  });

  it('a chosen part also shows those that train it second', () => {
    expect(names(groupsOf([lunge, squat, thrust], 'glutes', 'popular'))).toEqual([
      'glutes: Hip thrust,Przysiad',
    ]);
    expect(groupsOf([lunge], 'chest', 'popular')).toEqual([]);
  });

  it('follows the Polish alphabet', () => {
    const letters = [
      exercise('Łydki', 1, 'abs'),
      exercise('Mostek', 9, 'abs'),
      exercise('Lont', 5, 'abs'),
    ];
    expect(names(groupsOf(letters, null, 'alphabet'))).toEqual(['abs: Lont,Łydki,Mostek']);
  });
});

describe('choosing muscles', () => {
  it('main, helping, none', () => {
    const none = { main: [], helping: [] };
    const once = touchMuscle(none, 'glutes');
    const twice = touchMuscle(once, 'glutes');
    expect(once).toEqual({ main: ['glutes'], helping: [] });
    expect(twice).toEqual({ main: [], helping: ['glutes'] });
    expect(touchMuscle(twice, 'glutes')).toEqual(none);
  });

  it('leaves the other ones alone', () => {
    const chosen = { main: ['quads', 'glutes'], helping: ['calves'] } as const;
    expect(touchMuscle(chosen, 'glutes')).toEqual({
      main: ['quads'],
      helping: ['calves', 'glutes'],
    });
  });
});
