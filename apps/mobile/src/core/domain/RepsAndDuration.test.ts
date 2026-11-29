import { Duration } from './Duration';
import { Reps } from './Reps';

const seconds = (value: number): Duration => {
  const result = Duration.fromSeconds(value);
  if (!result.ok) throw new Error(result.error);
  return result.value;
};

describe('Reps', () => {
  it.each([0, 1, 12, 999])('accepts %p', (count) => {
    const result = Reps.of(count);
    expect(result.ok && result.value.count).toBe(count);
  });

  it.each([-1, 1000, 8.5, Number.NaN])('rejects %p', (count) => {
    expect(Reps.of(count)).toEqual({ ok: false, error: 'InvalidReps' });
  });

  it('equals by value', () => {
    const [a, b, c] = [Reps.of(8), Reps.of(8), Reps.of(9)];
    if (!a.ok || !b.ok || !c.ok) throw new Error('fixture');
    expect(a.value.equals(b.value)).toBe(true);
    expect(a.value.equals(c.value)).toBe(false);
  });
});

describe('Duration', () => {
  it('counts whole seconds', () => {
    expect(seconds(90).seconds).toBe(90);
  });

  it('is created from minutes', () => {
    const result = Duration.fromMinutes(6);
    expect(result.ok && result.value.seconds).toBe(360);
  });

  it.each([-1, 0.5, Number.NaN])('rejects %p seconds', (value) => {
    expect(Duration.fromSeconds(value)).toEqual({ ok: false, error: 'InvalidDuration' });
  });

  it('adds', () => {
    expect(seconds(40).plus(seconds(30)).seconds).toBe(70);
  });

  it('never goes below zero when subtracting, so a late timer shows 0:00', () => {
    expect(seconds(10).minus(seconds(30)).seconds).toBe(0);
    expect(seconds(30).minus(seconds(10)).seconds).toBe(20);
  });

  it('splits into clock parts', () => {
    expect(seconds(3_725).toParts()).toEqual({ hours: 1, minutes: 2, seconds: 5 });
  });

  it('equals by value', () => {
    expect(seconds(5).equals(seconds(5))).toBe(true);
    expect(seconds(5).equals(seconds(6))).toBe(false);
  });
});
