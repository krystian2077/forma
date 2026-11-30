import { groupsOf } from '../domain/parts';
import { bundledExercises } from '../testing/bundledExercises';

it('parts of the body leave nothing of the library out', () => {
  const all = bundledExercises();
  const shown = groupsOf(all, null, 'popular').flatMap(({ exercises }) => exercises);
  expect(shown).toHaveLength(all.length);
});
