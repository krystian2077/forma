import { endsRunning, endToKeep } from './sessionEnd';

const running = { status: 'active', ended_at: null, duration_s: 0, note: 'a' };
const finished = { status: 'finished', ended_at: 5_000, duration_s: 1_800, note: 'b' };

describe('the end of a workout', () => {
  it('survives a row that still calls the workout running', () => {
    expect(endToKeep('sessions', { ...finished, deleted_at: null }, running)).toEqual({
      status: 'finished',
      ended_at: 5_000,
      duration_s: 1_800,
    });
  });

  it('keeps nothing when the rows agree or the newer one ends it too', () => {
    expect(endToKeep('sessions', running, running)).toBeNull();
    expect(endToKeep('sessions', running, finished)).toBeNull();
    expect(endToKeep('sessions', finished, { ...finished, status: 'discarded' })).toBeNull();
  });

  it('keeps nothing of a removed workout, a missing one or another table', () => {
    expect(endToKeep('sessions', { ...finished, deleted_at: 9 }, running)).toBeNull();
    expect(endToKeep('sessions', undefined, running)).toBeNull();
    expect(endToKeep('plans', finished, running)).toBeNull();
  });

  it('lets a late row end a workout that is still running', () => {
    expect(endsRunning('sessions', running, finished)).toBe(true);
    expect(endsRunning('sessions', finished, running)).toBe(false);
    expect(endsRunning('sessions', finished, { ...finished, status: 'discarded' })).toBe(false);
    expect(endsRunning('sessions', running, { note: 'x' })).toBe(false);
    expect(endsRunning('plans', running, finished)).toBe(false);
  });
});
