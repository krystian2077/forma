import { setUpHistory } from '../testing/setUpHistory';

describe('the favorite exercise', () => {
  const one = [[40, 10]] as const;

  it('is the one done in the most workouts, not the one with the most sets', () => {
    const { repository, addWorkout } = setUpHistory();
    expect(repository.favoriteExercise()).toBeNull();
    addWorkout('a', { date: '2026-11-02', sets: { press: one, row: [...one, ...one, ...one] } });
    addWorkout('b', { date: '2026-11-04', sets: { press: one } });
    expect(repository.favoriteExercise()).toBe('press');
  });

  it('of equally frequent ones it is the latest', () => {
    const { repository, addWorkout } = setUpHistory();
    addWorkout('a', { date: '2026-11-02', sets: { apple: one } });
    addWorkout('b', { date: '2026-11-04', sets: { pear: one } });
    addWorkout('c', { date: '2026-11-05', status: 'discarded', sets: { apple: one } });
    expect(repository.favoriteExercise()).toBe('pear');
  });
});
