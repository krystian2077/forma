import { setUpHistory } from '../testing/setUpHistory';

jest.mock('expo-crypto', () => ({}));

describe('records of added weight', () => {
  function pullUps() {
    const world = setUpHistory();
    world.addWorkout('a', { date: '2026-11-16', sets: { pullup: [[10, 5]] } });
    world.local.save('sets', 'a-pullup-0', {
      created_at: 1,
      session_exercise_id: 'a-pullup',
      position: 0,
      side: 'both',
      is_warmup: false,
      weight_g: null,
      added_weight_g: 10_000,
      reps: 5,
      completed_at: 1,
    });
    return world;
  }
  const pullUp = (world: ReturnType<typeof pullUps>) => world.repository.setsOf('pullup')[0];

  it('lift the body of the last weighing on or before that day too', () => {
    const world = pullUps();
    world.weighIn('2026-11-01', 82);
    world.weighIn('2026-11-16', 80);
    world.weighIn('2026-11-20', 79);
    expect(pullUp(world)).toMatchObject({ grams: 10_000, load: 'added', body: 80_000 });
  });

  it('without a weighing before it are the belt alone, as before', () => {
    const world = pullUps();
    world.weighIn('2026-11-17', 80);
    expect(pullUp(world)).not.toHaveProperty('body');
  });

  it('are computed again after a weighing, and keep the belt as the heaviest', async () => {
    const world = pullUps();
    await world.keeper.refresh();
    const before = world.repository.fingerprints().get('pullup');
    world.weighIn('2026-11-10', 80);
    expect(world.repository.fingerprints().get('pullup')).not.toBe(before);
    await world.keeper.refresh();
    expect(world.keeper.of('pullup').heaviest).toMatchObject({ grams: 10_000, body: 80_000 });
  });
});
