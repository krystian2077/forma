import {
  clockText,
  draftOf,
  emptyDraft,
  moveOn,
  nextStep,
  press,
  shownText,
  sideText,
  textsOf,
  valuesOf,
  type DraftShape,
  type Key,
  type SetDraft,
  type SideValues,
} from './setDraft';

const shape = (kind: DraftShape['kind'], more: Partial<DraftShape> = {}): DraftShape => ({
  kind,
  isUnilateral: false,
  ...more,
});
const type = (draft: SetDraft, text: string): SetDraft =>
  [...text].reduce((current, key) => press(current, key as Key).draft, draft);
const refused = (draft: SetDraft, key: Key) => press(draft, key).isRefused;

describe('a set measured by time', () => {
  const empty = emptyDraft(shape('time'));

  it.each([
    ['5', '0:05', 5],
    ['45', '0:45', 45],
    ['130', '1:30', 90],
    ['1000', '10:00', 600],
    ['75', '0:75', 75],
  ])('%s is %s', (digits, shown, seconds) => {
    const draft = type(empty, digits);
    expect(shownText('time', draft.cells['both.time'] ?? '')).toBe(shown);
    expect(valuesOf(draft)).toEqual({ both: { grams: null, reps: 0, seconds } });
    expect(nextStep(draft).kind).toBe('save');
  });

  it('has no comma, does not begin with a zero, and ends at four digits', () => {
    expect(refused(empty, ',')).toBe(true);
    expect(refused(empty, '0')).toBe(true);
    expect(refused(type(empty, '1234'), '5')).toBe(true);
    expect(refused(type(empty, '1'), '0')).toBe(false);
  });

  it('waits for the time', () => {
    expect(nextStep(empty).kind).toBe('wait');
    expect(valuesOf(empty)).toBeNull();
  });

  it.each([1, 9, 59, 60, 61, 600, 754, 5999])('%s seconds come back the same', (seconds) => {
    const values = { both: { grams: null, reps: 0, seconds } };
    expect(valuesOf(draftOf(shape('time'), values))).toEqual(values);
  });
});

describe('cardio', () => {
  const empty = emptyDraft(shape('cardio'));

  it('goes from the time to the distance', () => {
    const timed = type(empty, '2000');
    expect(nextStep(timed)).toEqual({ kind: 'distance', cell: 'both.km' });
    const far = type(moveOn(timed), '2,6');
    expect(nextStep(far).kind).toBe('save');
    expect(valuesOf(far)).toEqual({ both: { grams: null, reps: 0, seconds: 1200, meters: 2600 } });
  });

  it('may have no distance', () => {
    const last = moveOn(type(empty, '2000'));
    expect(nextStep(last).kind).toBe('save');
    expect(valuesOf(last)).toEqual({ both: { grams: null, reps: 0, seconds: 1200 } });
  });

  it('never goes without the time', () => {
    const only = type({ ...empty, active: 'both.km' }, '2');
    expect(nextStep(only)).toEqual({ kind: 'time', cell: 'both.time' });
    expect(valuesOf(only)).toBeNull();
  });

  it('comes back the same', () => {
    const values = { both: { grams: null, reps: 0, seconds: 1234, meters: 5250 } };
    expect(valuesOf(draftOf(shape('cardio'), values))).toEqual(values);
  });
});

describe('a set of the body weight', () => {
  it('alone has only repetitions', () => {
    const draft = type(emptyDraft(shape('bodyweight', { load: 'none' })), '12');
    expect(Object.keys(draft.cells)).toEqual(['both.reps']);
    expect(valuesOf(draft)).toEqual({ both: { grams: null, reps: 12 } });
  });

  it.each(['added', 'band'] as const)('%s has kilograms as well', (load) => {
    const heavy = type(emptyDraft(shape('bodyweight', { load })), '10');
    expect(nextStep(heavy).kind).toBe('reps');
    const draft = type(moveOn(heavy), '8');
    const values = { both: { grams: 10_000, reps: 8, load } };
    expect(valuesOf(draft)).toEqual(values);
    expect(valuesOf(draftOf(shape('bodyweight', { load }), values))).toEqual(values);
  });

  it('on two sides', () => {
    const draft = type(emptyDraft(shape('bodyweight', { load: 'none', isUnilateral: true })), '8');
    expect(nextStep(draft)).toEqual({ kind: 'right', cell: 'right.reps' });
  });
});

describe('what one reads', () => {
  const side = (values: Partial<SideValues>): SideValues => ({ grams: null, reps: 0, ...values });

  it.each([
    [side({ grams: 42_500, reps: 12 }), '42,5 × 12'],
    [side({ reps: 12 }), '12'],
    [side({ grams: 10_000, reps: 8, load: 'added' }), '+10 × 8'],
    [side({ grams: 10_000, reps: 8, load: 'band' }), '−10 × 8'],
    [side({ seconds: 45 }), '0:45'],
    [side({ seconds: 1200, meters: 2600 }), '20:00 · 2,6 km'],
    [side({ seconds: 1200 }), '20:00'],
  ])('%j', (values, text) => {
    expect(sideText(values).replace(/ /g, ' ')).toBe(text);
  });

  it('an empty field stays empty, whatever its sign', () => {
    expect(shownText('kg', '', 'added')).toBe('');
    expect(shownText('time', '')).toBe('');
    expect(shownText('reps', '8', 'added')).toBe('8');
    expect(shownText('kg', '45')).toBe('45');
  });

  it('the clock fills from the right', () => {
    expect(['1', '12', '123', '1234', '10', '100'].map(clockText)).toEqual([
      '0:01',
      '0:12',
      '1:23',
      '12:34',
      '0:10',
      '1:00',
    ]);
  });

  it('of two sides each has its own', () => {
    const values = { left: side({ seconds: 30 }), right: side({ seconds: 90 }) };
    expect(textsOf(values)).toEqual({ left: { time: '30' }, right: { time: '130' } });
  });
});
