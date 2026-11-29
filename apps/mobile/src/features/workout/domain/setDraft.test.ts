import {
  backspace,
  clearCell,
  draftOf,
  emptyDraft,
  fill,
  focus,
  moveOn,
  nextStep,
  press,
  valuesOf,
  type CellKey,
  type DraftShape,
  type Key,
  type SetDraft,
} from './setDraft';

const weighted: DraftShape = { kind: 'weight_reps', isUnilateral: false };
const repsOnly: DraftShape = { kind: 'reps_only', isUnilateral: false };
const perSide: DraftShape = { kind: 'weight_reps', isUnilateral: true };
const repsPerSide: DraftShape = { kind: 'reps_only', isUnilateral: true };

const KG: CellKey = 'both.kg';
const REPS: CellKey = 'both.reps';

function type(draft: SetDraft, text: string): SetDraft {
  return [...text].reduce((current, key) => press(current, key as Key).draft, draft);
}
const typed = (text: string, shape = weighted) => type(emptyDraft(shape), text);
const textIn = (draft: SetDraft, cell: CellKey = KG) => draft.cells[cell];
const refused = (draft: SetDraft, key: Key) => press(draft, key).isRefused;

describe('a new draft', () => {
  it.each([
    [weighted, KG],
    [repsOnly, REPS],
    [perSide, 'left.kg'],
    [repsPerSide, 'left.reps'],
  ] as const)('%j is empty and starts in %s', (shape, active) => {
    const draft = emptyDraft(shape);
    expect(draft.active).toBe(active);
    expect(Object.values(draft.cells).every((text) => text === '')).toBe(true);
  });
});

describe('typing kilograms', () => {
  it.each([
    ['45', '45'],
    ['4', '4'],
    ['22,5', '22,5'],
    ['22,25', '22,25'],
    ['999,99', '999,99'],
    ['0', '0'],
    // A zero in front is only a beginning.
    ['05', '5'],
    ['0,5', '0,5'],
    [',5', '0,5'],
    // What does not fit is ignored.
    ['22,255', '22,25'],
    ['22,,5', '22,5'],
    ['1000', '100'],
    ['2,5,5', '2,55'],
  ])('%s gives %s', (keys, expected) => expect(textIn(typed(keys))).toBe(expected));

  it.each([
    ['a second comma', '22,', ','],
    ['a third decimal', '22,25', '5'],
    ['a fourth digit', '999', '9'],
  ] as const)('refuses %s', (_, before, key) => expect(refused(typed(before), key)).toBe(true));

  it('accepts everything else', () => {
    expect(refused(typed('99'), '9')).toBe(false);
    expect(refused(typed('22'), ',')).toBe(false);
  });
});

describe('typing reps', () => {
  it.each([
    ['12', '12'],
    ['999', '999'],
    ['1000', '100'],
    ['0', ''],
    ['10', '10'],
    ['1,2', '12'],
  ])('%s gives %s', (keys, expected) => {
    expect(textIn(typed(keys, repsOnly), REPS)).toBe(expected);
  });

  it.each([
    ['a comma', '1', ','],
    ['a leading zero', '', '0'],
    ['a fourth digit', '999', '9'],
  ] as const)('refuses %s', (_, before, key) => {
    expect(refused(typed(before, repsOnly), key)).toBe(true);
  });
});

describe('the first digit', () => {
  const filled = fill(emptyDraft(weighted), { both: { kg: '45', reps: '12' } });

  it('replaces what a shortcut put in', () => {
    expect(textIn(type(filled, '5'))).toBe('5');
    expect(textIn(type(filled, '50'))).toBe('50');
  });

  it('replaces also in the other cell, once it is chosen', () => {
    expect(textIn(type(focus(filled, REPS), '8'), REPS)).toBe('8');
  });

  it('replaces again after coming back to a cell', () => {
    const back = focus(focus(typed('45'), REPS), KG);
    expect(textIn(type(back, '6'))).toBe('6');
  });

  it('does not replace when the same cell is touched again', () => {
    expect(textIn(type(focus(typed('4'), KG), '5'))).toBe('45');
  });

  it('may be a comma', () => expect(textIn(type(filled, ','))).toBe('0,'));

  it('leaves the old value alone when it is refused', () => {
    const inReps = focus(filled, REPS);
    expect(textIn(type(inReps, ','), REPS)).toBe('12');
    expect(textIn(type(inReps, '0'), REPS)).toBe('12');
  });
});

describe('erasing', () => {
  it('takes the last character', () => {
    expect(textIn(backspace(typed('22,5')))).toBe('22,');
    expect(textIn(backspace(typed('')))).toBe('');
  });

  it('corrects a filled value instead of replacing it', () => {
    const filled = fill(emptyDraft(weighted), { both: { kg: '45', reps: '12' } });
    expect(textIn(type(backspace(filled), '7'))).toBe('47');
  });

  it('clears the whole cell when held', () => {
    const draft = clearCell(type(focus(typed('45'), REPS), '12'));
    expect(textIn(draft, REPS)).toBe('');
    expect(textIn(draft)).toBe('45');
  });
});

describe('the main button', () => {
  it('waits for kilograms', () => {
    expect(nextStep(emptyDraft(weighted))).toEqual({ kind: 'wait' });
  });

  it('leads from kilograms to reps', () => {
    expect(nextStep(typed('45'))).toEqual({ kind: 'reps', cell: REPS });
  });

  it('waits in empty reps', () => {
    expect(nextStep(moveOn(typed('45')))).toEqual({ kind: 'wait' });
  });

  it('saves when both are there', () => {
    expect(nextStep(type(moveOn(typed('45')), '12'))).toEqual({ kind: 'save' });
  });

  it('leads back to kilograms when reps came first', () => {
    const draft = type(focus(emptyDraft(weighted), REPS), '12');
    expect(nextStep(draft)).toEqual({ kind: 'weight', cell: KG });
  });

  it('needs only reps without a weight', () => {
    expect(nextStep(emptyDraft(repsOnly))).toEqual({ kind: 'wait' });
    expect(nextStep(typed('15', repsOnly))).toEqual({ kind: 'save' });
  });

  it('accepts zero kilograms', () => {
    expect(nextStep(typed('0'))).toEqual({ kind: 'reps', cell: REPS });
  });

  it('accepts a number that ends with a comma', () => {
    const draft = type(moveOn(typed('45,')), '12');
    expect(nextStep(draft)).toEqual({ kind: 'save' });
    expect(valuesOf(draft)?.both).toEqual({ grams: 45_000, reps: 12 });
  });

  it('goes through both sides in the order of the specification', () => {
    let draft = emptyDraft(perSide);
    const steps: string[] = [];
    for (const text of ['20', '10', '20', '9']) {
      draft = type(draft, text);
      const step = nextStep(draft);
      steps.push(`${draft.active} ${step.kind}`);
      draft = moveOn(draft);
    }
    expect(steps).toEqual(['left.kg reps', 'left.reps right', 'right.kg reps', 'right.reps save']);
  });

  it('goes from the left reps to the right ones without a weight', () => {
    expect(nextStep(typed('10', repsPerSide))).toEqual({ kind: 'right', cell: 'right.reps' });
  });

  it('stays where it is when there is nowhere to go', () => {
    const draft = type(moveOn(typed('45')), '12');
    expect(moveOn(draft)).toBe(draft);
    expect(moveOn(emptyDraft(weighted)).active).toBe(KG);
  });
});

describe('the values', () => {
  it.each([
    ['22,5', 22_500],
    ['0,05', 50],
    ['999,99', 999_990],
    // 1.1 + 2.2 style errors would show here.
    ['16,15', 16_150],
    ['0', 0],
  ])('%s kg are %s g', (text, grams) => {
    expect(valuesOf(type(moveOn(typed(text)), '8'))?.both).toEqual({ grams, reps: 8 });
  });

  it('are nothing until every cell is there', () => {
    expect(valuesOf(typed('45'))).toBeNull();
    expect(valuesOf(emptyDraft(repsOnly))).toBeNull();
  });

  it('have no weight in a set of reps only', () => {
    expect(valuesOf(typed('15', repsOnly))?.both).toEqual({ grams: null, reps: 15 });
  });

  it('keep the sides apart', () => {
    const draft = fill(emptyDraft(perSide), {
      left: { kg: '20', reps: '10' },
      right: { kg: '17,5', reps: '9' },
    });
    expect(valuesOf(draft)).toEqual({
      left: { grams: 20_000, reps: 10 },
      right: { grams: 17_500, reps: 9 },
    });
  });
});

describe('a saved set opened for editing', () => {
  it.each([
    [45_000, '45'],
    [22_500, '22,5'],
    [22_250, '22,25'],
    [50, '0,05'],
    [0, '0'],
  ])('shows %s g as %s', (grams, expected) => {
    const draft = draftOf(weighted, { both: { grams, reps: 12 } });
    expect(draft.cells).toEqual({ [KG]: expected, [REPS]: '12' });
    expect(draft.active).toBe(KG);
  });

  it('gives back what it was made of', () => {
    const values = { left: { grams: 20_500, reps: 10 }, right: { grams: 20_000, reps: 8 } };
    expect(valuesOf(draftOf(perSide, values))).toEqual(values);
  });

  // Entered in pounds elsewhere: more decimals than the keypad can show.
  it('rounds a weight the keypad cannot show to the nearest hundredth', () => {
    expect(draftOf(weighted, { both: { grams: 20_412, reps: 5 } }).cells[KG]).toBe('20,41');
    expect(draftOf(weighted, { both: { grams: 20_418, reps: 5 } }).cells[KG]).toBe('20,42');
  });
});

describe('a shortcut', () => {
  it('fills every cell and starts in the first', () => {
    const draft = fill(focus(emptyDraft(weighted), REPS), { both: { kg: '45', reps: '12' } });
    expect(draft.cells).toEqual({ [KG]: '45', [REPS]: '12' });
    expect(draft.active).toBe(KG);
    expect(nextStep(draft)).toEqual({ kind: 'save' });
  });

  const both = { both: { kg: '45', reps: '12' } };
  const sides = { left: { kg: '20', reps: '10' }, right: { kg: '17,5', reps: '9' } };

  it('from both sides together fills each side', () => {
    expect(fill(emptyDraft(perSide), both).cells).toEqual({
      'left.kg': '45',
      'left.reps': '12',
      'right.kg': '45',
      'right.reps': '12',
    });
  });

  it('from separate sides takes the left one', () => {
    expect(fill(emptyDraft(weighted), sides).cells).toEqual({ [KG]: '20', [REPS]: '10' });
  });

  it('from reps only leaves the weight to be typed', () => {
    const draft = fill(emptyDraft(weighted), { both: { reps: '12' } });
    expect(draft.cells).toEqual({ [KG]: '', [REPS]: '12' });
    expect(nextStep(draft)).toEqual({ kind: 'wait' });
  });

  it('from nothing empties the cells', () => {
    expect(fill(typed('45'), {}).cells).toEqual({ [KG]: '', [REPS]: '' });
  });
});
