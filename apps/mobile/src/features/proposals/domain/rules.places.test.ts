import { covers, isAbout, proposalsFrom, upgradeKey, type Proposal } from './rules';
import { facts, item, session, told } from './testing/facts';

describe('an exercise at two places of the plan', () => {
  const ready = { sets: 3, reps: 12 };
  const heavy = item({ itemId: 'a', dayName: 'Siła', ready, sessions: [session(2, 45)] });
  const light = item({ itemId: 'b', dayName: 'Objętość', ready, sessions: [session(5, 30)] });

  it('gets a proposal for each place: two ranges are two goals', () => {
    expect(proposalsFrom(facts({ items: [heavy, light] }))).toMatchObject([
      { key: 'progression:a:day-2', itemId: 'a', grams: 47_500, dayName: 'Siła' },
      { key: 'progression:b:day-5', itemId: 'b', grams: 32_500, dayName: 'Objętość' },
    ]);
  });

  it('one card when both go the same way to the same weight', () => {
    const same = { ...light, sessions: [session(5, 45)] };
    const found = proposalsFrom(facts({ items: [heavy, same] }));
    expect(found).toEqual([
      expect.objectContaining({
        key: 'progression:a:day-2',
        itemId: 'a',
        also: [{ itemId: 'b', key: 'progression:b:day-5' }],
      }),
    ]);
    expect(found[0]).not.toHaveProperty('dayName');
  });

  it('two cards when one goes up and the other down', () => {
    const tired = { ...light, ready: null, below: 8, sessions: [session(9, 45), session(5, 45)] };
    expect(told({ items: [heavy, tired] })).toEqual(['progression:a:day-2', 'progression:b:day-5']);
  });

  it('an answer to one card is about every place it covers', () => {
    const [card] = proposalsFrom(
      facts({ items: [heavy, { ...light, sessions: [session(5, 45)] }] }),
    );
    if (!card) throw new Error('no card');
    expect(covers(card, 'progression:b:day-5')).toBe(true);
    expect(covers(card, 'progression:b:day-9')).toBe(false);
    expect([isAbout(card, 'a'), isAbout(card, 'b'), isAbout(card, 'c')]).toEqual([
      true,
      true,
      false,
    ]);
  });
});

describe('an answer of an older version', () => {
  const old: Proposal = {
    kind: 'progression',
    key: 'progression:row:2026-11-30',
    itemId: 'item-1',
    exerciseId: 'row',
    name: 'Wiosłowanie',
    grams: 47_500,
    sets: 3,
    reps: 12,
  };

  it('keyed by the exercise gets the key of its place', () => {
    expect(upgradeKey(old).key).toBe('progression:item-1:2026-11-30');
  });

  it('keyed by the place already, or of another kind, stays as it is', () => {
    const fresh = { ...old, key: 'progression:item-1:2026-11-30' };
    expect(upgradeKey(fresh)).toBe(fresh);
    const swap: Proposal = {
      ...old,
      kind: 'swap',
      key: 'swap:row:tbar',
      to: { id: 't', name: 'T' },
    };
    expect(upgradeKey(swap)).toBe(swap);
  });
});
