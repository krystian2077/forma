import { NO_PROGRESS } from '../application/exerciseState';
import { parseProgress } from './parseProgress';

const good = {
  current: 1,
  exercises: {
    a: NO_PROGRESS,
    c: { ...NO_PROGRESS, load: 'band', timing: 5 },
    b: { ...NO_PROGRESS, draft: { cells: { 'both.kg': '4' }, active: 'both.kg', isFresh: false } },
  },
};
const broken = (changes: object) => ({ ...good, exercises: { a: { ...NO_PROGRESS, ...changes } } });

describe('stored progress', () => {
  it('is read as it was written', () => expect(parseProgress(good)).toEqual(good));

  it.each([
    ['nothing', null],
    ['a text', 'progress'],
    ['no place', { exercises: {} }],
    ['a negative place', { ...good, current: -1 }],
    ['no exercises', { current: 0, exercises: null }],
    ['an exercise that is not one', { current: 0, exercises: { a: 5 } }],
    ['a fraction of a row', broken({ extra: 0.5 })],
    ['no warm-up sets', broken({ openWarmups: undefined })],
    ['a load nobody knows', broken({ load: 'rocket' })],
    ['a moment that is not one', broken({ timing: 'now' })],
    ['a draft without cells', broken({ draft: { active: 'both.kg' } })],
    ['a correction without a cell', broken({ editDraft: { cells: {} } })],
  ])('is ignored with %s', (_, data) => expect(parseProgress(data)).toBeNull());
});
