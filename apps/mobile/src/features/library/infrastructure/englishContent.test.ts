import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { appBundle } from './appBundle';
import { createSqliteLibrary } from './sqliteContentStore';
import { toExercise, type ExerciseData } from './toExercise';

const bundle = appBundle();
const exercises = bundle.items('exercises');
const squat = exercises.find(({ data }) => data['base_key'] === 'back_squat') ?? exercises[0];
if (!squat) throw new Error('the app carries content');
const data = squat.data as unknown as ExerciseData;

describe('the content in English', () => {
  it('shows the English name and technique, keeping the Polish name to search by', () => {
    const exercise = toExercise(squat.id, data, 'en');
    expect(exercise.name).toBe(data.name_en);
    expect(exercise.shortName).toBe(data.name_en);
    expect(exercise.namePl).toBe(data.name_pl);
    expect(exercise.technique).toEqual(data.technique_en);
  });

  it('falls back to Polish where an English text is missing', () => {
    const exercise = toExercise(squat.id, { ...data, technique_en: null }, 'en');
    expect(exercise.technique).toEqual(data.technique_pl);
    expect(toExercise(squat.id, data).name).toBe(data.name_pl);
  });

  it('has an English technique for every exercise, with the same steps as the Polish', () => {
    for (const { data: one } of exercises) {
      const { technique_pl: pl, technique_en: en } = one as unknown as ExerciseData;
      expect(en?.steps.length).toBe(pl.steps.length);
      expect(en?.mistakes.length).toBe(pl.mistakes.length);
    }
  });

  it('reads the catalog again when the language changes', () => {
    const { local } = createLocalDatabase();
    let language: 'pl' | 'en' = 'pl';
    const library = createSqliteLibrary(local, () => language);
    library.store.addBundled('exercises', [squat]);
    library.store.finishBundle('exercises', 'test');
    expect(library.exercises.all()[0]?.name).toBe(data.name_pl);
    language = 'en';
    expect(library.exercises.all()[0]?.name).toBe(data.name_en);
  });
});
