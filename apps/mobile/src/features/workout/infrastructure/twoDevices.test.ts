import { started } from '../testing/setUpWorkout';

describe('two devices that saved a set in the same place', () => {
  function clash(reps: number[], side: 'both' | 'left' = 'both') {
    const world = started();
    world.save('45', '12');
    const mine = world.storedSets()[0];
    if (!mine) throw new Error('No set');
    const { id: _, updated_at: _at, version: _v, deleted_at: _d, ...rest } = mine;
    reps.forEach((one, index) =>
      world.local.save('sets', `other-${index}`, { ...rest, side, reps: one }),
    );
    world.store.reload();
    return world;
  }
  const told = ({ store }: ReturnType<typeof clash>) =>
    store.view()?.exercise.saved.map(({ values }) => values.both?.reps);

  it('both are shown, in order, each in a place of its own', () => {
    const world = clash([9, 7]);
    expect(told(world)?.sort()).toEqual([12, 7, 9]);
    const places = world.store.view()?.exercise.saved.map(({ position }) => position);
    expect(new Set(places).size).toBe(3);
  });

  it('each can be removed alone, and it is really gone', () => {
    const world = clash([9]);
    const set = world.store.view()?.exercise.saved.find(({ values }) => values.both?.reps === 9);
    world.store.remove({ isWarmup: false, position: set?.position ?? -1 });
    expect(told(world)).toEqual([12]);
    expect(world.storedSets().map(({ reps }) => reps)).toEqual([12]);
    world.store.undo();
    expect(told(world)?.sort()).toEqual([12, 9]);
  });

  it('the next set takes a free place', () => {
    const world = clash([9]);
    world.store.addSet();
    world.save('45', '5');
    expect(told(world)?.sort()).toEqual([12, 5, 9]);
  });
});
