import { ExerciseSearch } from '../domain/search/ExerciseSearch';
import { bundledExercises } from '../testing/bundledExercises';

const search = new ExerciseSearch(bundledExercises());

const told = (text: string) => {
  const match = search.match(text);
  if (match.kind === 'sure') return match.exercise.key;
  if (match.kind === 'unsure') return `? ${match.candidates[0]?.key}`;
  return 'unknown';
};

describe('names from a pasted plan', () => {
  it.each([
    ['lat pulldown', 'lat_pulldown'],
    ['Lat Pulldown', 'lat_pulldown'],
    ['rdl', 'romanian_deadlift'],
    ['RDL', 'romanian_deadlift'],
    ['wyciskanie na ławce', 'bench_press'],
    ['hip thrust', 'machine_hip_thrust'],
    ['plank', 'plank'],
    ['martwy ciąg rumuński', 'romanian_deadlift'],
  ])('%s is %s', (text, expected) => {
    expect(told(text)).toBe(expected);
  });

  it.each(['hip thrust maszyna', 'wiosłowanie hantlem', 'lat puldown', 'przysiad bulgarsky'])(
    '%s is not decided for the person',
    (text) => {
      expect(told(text)).toMatch(/^\?|_/);
      expect(told(text)).not.toBe('unknown');
    },
  );

  it.each(['zzzzzz', 'spacer z psem po lesie'])('%s is nothing known', (text) => {
    expect(told(text)).toBe('unknown');
  });

  it.each(['uginanie', 'odwodzenie', 'biceps', 'wiosło'])('%s may be one of many', (text) => {
    expect(search.match(text).kind).toBe('unsure');
  });

  it('gives at most two to choose from', () => {
    const match = search.match('biceps');
    expect(match.kind === 'unsure' && match.candidates).toHaveLength(2);
  });
});
