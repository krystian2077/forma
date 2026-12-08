import { setUp } from '../testing/setUpWorkout';

const ITEMS = [
  { key: 'pulldown', shortName: 'Lat pulldown', sets: 4 },
  { key: 'squat', sets: 3 },
  { key: 'push_up', setType: 'reps_only' as const, sets: 1 },
];

describe('a lighter week', () => {
  it('begins a day of the plan with half of its sets, rounded up', () => {
    const world = setUp(ITEMS);
    world.setLighterWeek(true);
    world.store.start('day');
    expect(world.rows()).toEqual(['1 active', '2 future']);
    world.store.go(1);
    expect(world.rows()).toEqual(['1 active', '2 future']);
    world.store.go(2);
    expect(world.rows()).toEqual(['1 active']);
  });

  it('keeps what was done: a set more is still a set', () => {
    const world = setUp(ITEMS);
    world.setLighterWeek(true);
    world.store.start('day');
    world.save('40', '10');
    world.save('40', '10');
    world.store.addSet();
    world.save('40', '9');
    expect(world.storedSets()).toHaveLength(3);
  });

  it('is the same after the app is opened again', () => {
    const world = setUp(ITEMS);
    world.setLighterWeek(true);
    world.store.start('day');
    world.setLighterWeek(false);
    expect(world.rows(world.createStore())).toEqual(['1 active', '2 future']);
  });

  it('stays lighter when an exercise is replaced for today', () => {
    const world = setUp(ITEMS);
    world.setLighterWeek(true);
    world.store.start('day');
    expect(world.store.swap('squat')).toBe(true);
    expect(world.rows()).toEqual(['1 active', '2 future']);
  });

  it('does not change a workout that is in no plan', () => {
    const world = setUp(ITEMS);
    world.setLighterWeek(true);
    world.store.startWith('Wolny', ['squat']);
    expect(world.rows()).toEqual(['1 active', '2 future', '3 future']);
  });

  it('is shortened again when there are only thirty minutes', () => {
    const world = setUp([
      { key: 'pulldown', sets: 6, rest: 180 },
      { key: 'squat', sets: 6, rest: 180 },
      { key: 'push_up', setType: 'reps_only' as const, sets: 6, rest: 180 },
    ]);
    world.setLighterWeek(true);
    world.store.start('day', 30);
    expect(world.store.view()?.rows.length).toBeLessThanOrEqual(3);
  });
});
