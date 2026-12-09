import { fitSet } from './fitSet';
import { parseSetUtterance } from './parseSetUtterance';

const WEIGHTED = { kg: true, reps: true };
const REPS_ONLY = { kg: false, reps: true };
const fit = (text: string, needs = WEIGHTED) => fitSet(parseSetUtterance(text), needs);

describe('what was heard, for this exercise', () => {
  it('is ready with the weight and the reps', () => {
    expect(fit('sześćdziesiąt na dziesięć')).toEqual({ kind: 'ready', grams: 60_000, reps: 10 });
  });

  it('asks for the weight when only the reps were heard', () => {
    expect(fit('dziesięć powtórzeń')).toEqual({
      kind: 'missing',
      field: 'kg',
      grams: null,
      reps: 10,
    });
  });

  it('asks for the reps when only the weight was heard', () => {
    expect(fit('sześćdziesiąt kilo')).toEqual({
      kind: 'missing',
      field: 'reps',
      grams: 60_000,
      reps: null,
    });
  });

  it('does not guess what a lone number is when there is a weight to say', () => {
    expect(fit('dwanaście')).toEqual({ kind: 'unclear' });
  });

  it('takes a lone number as reps when there is no weight', () => {
    expect(fit('dwanaście', REPS_ONLY)).toEqual({ kind: 'ready', grams: null, reps: 12 });
    expect(fit('dwanaście powtórzeń', REPS_ONLY)).toEqual({ kind: 'ready', grams: null, reps: 12 });
  });

  it('does not take half a rep', () => {
    expect(fit('dwanaście i pół', REPS_ONLY)).toEqual({ kind: 'unclear' });
  });

  it('does not drop a weight said for an exercise without one', () => {
    expect(fit('sześćdziesiąt na dziesięć', REPS_ONLY)).toEqual({ kind: 'unclear' });
  });

  it('passes on the rest', () => {
    expect(fit('tak samo')).toEqual({ kind: 'repeat' });
    expect(fit('pomiń')).toEqual({ kind: 'skip' });
    expect(fit('dzień dobry')).toEqual({ kind: 'unclear' });
  });
});
