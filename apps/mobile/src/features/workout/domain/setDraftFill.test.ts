import {
  emptyDraft,
  fill,
  focus,
  nextStep,
  press,
  type CellKey,
  type DraftShape,
  type Key,
  type SetDraft,
} from './setDraft';

const weighted: DraftShape = { kind: 'weight_reps', isUnilateral: false };
const perSide: DraftShape = { kind: 'weight_reps', isUnilateral: true };

const KG: CellKey = 'both.kg';
const REPS: CellKey = 'both.reps';

function type(draft: SetDraft, text: string): SetDraft {
  return [...text].reduce((current, key) => press(current, key as Key).draft, draft);
}
const typed = (text: string, shape = weighted) => type(emptyDraft(shape), text);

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

  it('from one side keeps what is typed on the other, and goes to what is left', () => {
    const left = fill(emptyDraft(perSide), { left: sides.left });
    expect(left.cells).toEqual({
      'left.kg': '20',
      'left.reps': '10',
      'right.kg': '',
      'right.reps': '',
    });
    expect(left.active).toBe('right.kg');

    const both = fill(left, { right: sides.right });
    expect(both.cells).toEqual({
      'left.kg': '20',
      'left.reps': '10',
      'right.kg': '17,5',
      'right.reps': '9',
    });
    expect(both.active).toBe('left.kg');
  });

  it('from nothing empties the cells', () => {
    expect(fill(typed('45'), {}).cells).toEqual({ [KG]: '', [REPS]: '' });
  });
});
