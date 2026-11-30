import { planItems } from '@/platform/db/schema/plan';
import { sessionExercises } from '@/platform/db/schema/training';

import { setUp, started } from '../testing/setUpWorkout';

const PAIR = [
  { key: 'thrust', shortName: 'Hip thrust', sets: 2, superset: 'A' },
  { key: 'abduction', shortName: 'Odwodzenie', sets: 2, superset: 'A' },
  { key: 'row', shortName: 'Wiosłowanie', sets: 1 },
];
const CIRCUIT = ['a', 'b', 'c'].map((key) => ({ key, sets: 2, superset: 'A' }));

type World = ReturnType<typeof started>;

/** Does the set and goes where it is told; a line after whoever is followed by a rest. */
function play(world: World, sets: number): string {
  const heard: boolean[] = [];
  world.store.onSaved(({ isRoundOpen }) => heard.push(isRoundOpen));
  const way: string[] = [];
  for (let index = 0; index < sets; index += 1) {
    const name = world.store.view()?.exercise.exerciseId ?? '';
    const result = world.save('40', '10');
    way.push(`${name}${heard.at(-1) ? '' : '|'}`);
    if (result.kind !== 'saved') break;
    if (result.turn !== null) world.store.go(result.turn);
    else if (result.isExerciseDone) world.store.go(world.store.next() ?? -1);
  }
  return way.join(' ');
}

describe('turns', () => {
  it('go round, and a rest comes only after the whole round', () => {
    expect(play(started(PAIR), 5)).toBe('thrust abduction| thrust abduction| row|');
  });

  it('of a circuit go through all of it', () => {
    expect(play(started(CIRCUIT), 6)).toBe('a b c| a b c|');
  });

  it('end for those who have fewer sets', () => {
    const uneven = [
      { key: 'a', sets: 1, superset: 'A' },
      { key: 'b', sets: 3, superset: 'A' },
    ];
    expect(play(started(uneven), 4)).toBe('a b| b| b|');
  });

  it('catch up when one began in the middle', () => {
    const world = started(CIRCUIT);
    world.store.go(1);
    expect(play(world, 3)).toBe('b a c|');
  });

  it('leave out what is skipped', () => {
    const world = started(CIRCUIT);
    world.store.go(1);
    world.store.skip();
    world.store.go(0);
    expect(play(world, 4)).toBe('a c| a c|');
  });

  it('do not count warm-ups', () => {
    const world = started(PAIR);
    world.store.addWarmup();
    const result = world.save('20', '10');
    expect(result).toMatchObject({ kind: 'saved', turn: null });
    expect(play(world, 4)).toBe('thrust abduction| thrust abduction|');
  });

  it('two supersets next to each other do not mix', () => {
    const both = [
      { key: 'a', sets: 1, superset: 'A' },
      { key: 'b', sets: 1, superset: 'A' },
      { key: 'c', sets: 1, superset: 'B' },
      { key: 'd', sets: 1, superset: 'B' },
    ];
    expect(play(started(both), 4)).toBe('a b| c d|');
  });

  it('one exercise with a mark is no superset', () => {
    const world = started([{ key: 'a', sets: 2, superset: 'A' }, { key: 'b' }]);
    expect(world.store.view()?.superset).toBeNull();
    expect(play(world, 2)).toBe('a| a|');
  });
});

describe('what the screen shows', () => {
  it('names the superset, the round and everybody in it', () => {
    const world = started(PAIR);
    expect(world.store.view()?.superset).toEqual({
      mark: 'A',
      round: 1,
      rounds: 2,
      members: [
        { index: 0, label: 'A1', name: 'Hip thrust', done: 0, isHere: true },
        { index: 1, label: 'A2', name: 'Odwodzenie', done: 0, isHere: false },
      ],
    });
    play(world, 2);
    expect(world.store.view()?.superset).toMatchObject({ round: 2 });
    play(world, 2);
    expect(world.store.view()?.superset).toBeNull();
    world.store.go(0);
    expect(world.store.view()?.superset).toMatchObject({ round: 2, rounds: 2 });
  });

  it('stays the same object while one types', () => {
    const world = started(PAIR);
    const before = world.store.view()?.superset;
    world.type('4');
    expect(world.store.view()?.superset).toBe(before);
  });
});

describe('the workout keeps how it began', () => {
  it('also when the plan changes meanwhile', () => {
    const world = started(PAIR);
    world.db.update(planItems).set({ superset_group: null }).run();
    expect(world.createStore().view()?.superset).toMatchObject({ mark: 'A' });
  });

  it('and without the module it has no supersets at all', () => {
    const world = setUp(PAIR);
    world.setSupersets(false);
    world.store.start('day');
    expect(world.store.view()?.superset).toBeNull();
    expect(world.db.select().from(sessionExercises).all()[0]?.superset_group).toBeNull();
    expect(play(world, 3)).toBe('thrust| thrust| abduction|');
  });
});
