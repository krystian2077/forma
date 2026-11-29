import { renderHook } from '@testing-library/react-native';

import '@/platform/i18n/i18n';

import { kilograms, useHistoryTexts, volumeText } from './useHistoryTexts';

const texts = async () => (await renderHook(() => useHistoryTexts())).result.current;
const lift = { setId: 's', sessionId: 'w', date: '2026-11-30' };
const plain = (text: string) => text.replace(/ /g, ' ');

describe('texts about the past', () => {
  it.each([
    [{ kind: 'weight', difference: 2500 }, '+2,5 kg'],
    [{ kind: 'weight', difference: -5000 }, '−5 kg'],
    [{ kind: 'reps', difference: 1 }, '+1 powt.'],
    [{ kind: 'reps', difference: -2 }, '−2 powt.'],
    [{ kind: 'total', difference: 3 }, '+3 powt. łącznie'],
    [{ kind: 'same' }, 'bez zmian'],
  ] as const)('%j is %s', async (comparison, expected) => {
    expect(plain((await texts()).comparison(comparison))).toBe(expected);
  });

  it.each([
    ['weight', 47_500, 8, '47,5 kg'],
    ['reps', 40_000, 12, '12 powt. × 40 kg'],
    ['reps', 0, 15, '15 powt.'],
  ] as const)('a record of %s', async (...[kind, grams, reps, expected]) => {
    const { record } = await texts();
    expect(plain(record({ ...lift, kind, grams, reps }))).toBe(expected);
  });

  it.each([
    [1, 'od 1 tygodnia'],
    [4, 'od 4 tygodni'],
    [5, 'od 5 tygodni'],
  ])('%i weeks', async (count, expected) => {
    expect((await texts()).strongest('Góra', count)).toContain(expected);
  });

  it('badges have a name and a mark', async () => {
    const { badge, badgeMark } = await texts();
    expect(badge({ kind: 'tons' })).toBe('Tony');
    expect(badgeMark({ kind: 'tons', level: 10 })).toBe('10 t');
    expect(badgeMark({ kind: 'balance', level: null })).toBe('L=P');
  });

  it('kilograms are exact, volume is round', () => {
    expect(kilograms(42_250)).toBe('42,25');
    expect(plain(volumeText(6_840_400))).toBe('6 840');
  });
});
