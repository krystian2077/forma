import { partOf } from '../domain/parts';
import { countOf, FOCUSES, PLACES, quickWorkout, swapped, TIMES } from '../domain/quickWorkout';
import { bundledExercises } from '../testing/bundledExercises';

const all = bundledExercises();
const every = FOCUSES.flatMap((focus) =>
  PLACES.flatMap((place) => TIMES.map((minutes) => ({ focus, place, minutes }))),
);

describe.each(every)('$focus, $place, $minutes min', (request) => {
  const items = quickWorkout(all, request);

  it('has as many exercises as there is time for, each of them once', () => {
    expect(items.length).toBe(countOf(request.minutes));
    expect(new Set(items.map(({ exercise }) => exercise.id)).size).toBe(items.length);
  });

  it('asks only for what is there and for what one can do', () => {
    const allowed = { gym: null, home: ['dumbbell', 'bodyweight'], none: ['bodyweight'] };
    const equipment = allowed[request.place];
    for (const { exercise, sets, reps } of items) {
      if (equipment) expect(equipment).toContain(exercise.equipment);
      expect(exercise.level).not.toBe('advanced');
      expect(['weight_reps', 'reps_only']).toContain(exercise.setType);
      expect(sets).toBe(3);
      expect(reps).toEqual(exercise.isCompound ? [8, 12] : [10, 15]);
    }
  });

  it('is the same every time', () => {
    expect(quickWorkout([...all].reverse(), request)).toEqual(items);
  });
});

const parts = (request: Parameters<typeof quickWorkout>[1]) =>
  quickWorkout(all, request).map(({ exercise }) => partOf(exercise));

describe('what a workout contains', () => {
  it.each(PLACES)('the whole body: legs, a push and a pull (%s)', (place) => {
    const found = parts({ focus: 'full', place, minutes: 30 });
    expect(found.some((part) => part === 'legs' || part === 'glutes')).toBe(true);
    expect(found.some((part) => part === 'chest' || part === 'shoulders')).toBe(true);
    expect(found).toContain('back');
  });

  it('glutes and legs: a thrust, a squat, a hinge and something for the sides', () => {
    const items = quickWorkout(all, { focus: 'legs', place: 'gym', minutes: 60 });
    const mains = items.map(({ exercise }) => exercise.primaryMuscles[0]);
    expect(mains.slice(0, 3)).toEqual(['glutes', 'quads', 'hamstrings']);
    expect(mains.slice(3, 5)).toEqual(['abductors', 'hamstrings']);
    expect(mains).toContain('calves');
    expect(items[0]?.exercise.isCompound).toBe(true);
  });

  it('the first exercises are compound ones', () => {
    for (const focus of ['full', 'legs', 'upper', 'push'] as const) {
      const items = quickWorkout(all, { focus, place: 'gym', minutes: 60 });
      expect(items.slice(0, 2).every(({ exercise }) => exercise.isCompound)).toBe(true);
    }
  });

  it('nothing at all before the library has arrived', () => {
    expect(quickWorkout([], { focus: 'full', place: 'gym', minutes: 60 })).toEqual([]);
  });

  it('own exercises are left out: nobody knows how good they are', () => {
    const own = all.map((one) => ({ ...one, isOwn: true }));
    expect(quickWorkout(own, { focus: 'full', place: 'gym', minutes: 60 })).toEqual([]);
  });
});

describe('swapping', () => {
  const items = quickWorkout(all, { focus: 'upper', place: 'gym', minutes: 60 });

  it('gives another exercise for the same muscle, in the same place', () => {
    const next = swapped(all, 'gym', { items, index: 0 });
    expect(next[0]?.exercise.id).not.toBe(items[0]?.exercise.id);
    expect(next[0]?.exercise.primaryMuscles[0]).toBe(items[0]?.exercise.primaryMuscles[0]);
    expect(next.slice(1)).toEqual(items.slice(1));
  });

  it('goes round all of them, never to one that is there already, and comes back', () => {
    const seen = new Set<string>();
    let now = items;
    for (let step = 0; step < 60; step += 1) {
      now = swapped(all, 'gym', { items: now, index: 0 });
      const id = now[0]?.exercise.id ?? '';
      expect(now.filter(({ exercise }) => exercise.id === id)).toHaveLength(1);
      if (id === items[0]?.exercise.id) break;
      expect(seen.has(id)).toBe(false);
      seen.add(id);
    }
    expect(now[0]?.exercise.id).toBe(items[0]?.exercise.id);
    expect(seen.size).toBeGreaterThan(1);
  });

  it('changes nothing where there is nothing to change', () => {
    expect(swapped(all, 'gym', { items, index: 99 })).toBe(items);
    const one = items.slice(0, 1);
    const only = one.map(({ exercise }) => exercise);
    expect(swapped(only, 'gym', { items: one, index: 0 })).toEqual(one);
    expect(swapped([], 'gym', { items: one, index: 0 })).toEqual(one);
  });
});
