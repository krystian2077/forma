import { Weight } from './Weight';

const kg = (value: number): Weight => {
  const result = Weight.fromKilograms(value);
  if (!result.ok) throw new Error(result.error);
  return result.value;
};

describe('Weight', () => {
  it.each([
    [0, 0],
    [22.5, 22_500],
    [61.4, 61_400],
    [1.25, 1_250],
    [999.75, 999_750],
  ])('stores %p kg as whole grams', (value, grams) => {
    expect(kg(value).grams).toBe(grams);
  });

  it.each([-0.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects %p kg', (value) => {
    expect(Weight.fromKilograms(value)).toEqual({ ok: false, error: 'InvalidWeight' });
  });

  it.each([1.5, -1, Number.MAX_SAFE_INTEGER + 1])('rejects %p grams', (value) => {
    expect(Weight.fromGrams(value)).toEqual({ ok: false, error: 'InvalidWeight' });
  });

  it('rejects an invalid number of pounds', () => {
    expect(Weight.fromPounds(-1)).toEqual({ ok: false, error: 'InvalidWeight' });
  });

  it.each([45, 100, 135, 2.5])('shows %p lb back unchanged after storing grams', (value) => {
    const result = Weight.fromPounds(value);
    expect(result.ok && result.value.toPounds()).toBe(value);
  });

  it('adds without floating point drift', () => {
    expect(kg(0.1).plus(kg(0.2)).toKilograms()).toBe(0.3);
  });

  it('multiplies by repetitions to get volume', () => {
    expect(kg(22.5).times(12).toKilograms()).toBe(270);
  });

  it('refuses to multiply by a fraction, which no repetition count can be', () => {
    expect(() => kg(10).times(1.5)).toThrow('whole, non-negative');
  });

  it('compares and equals by value', () => {
    expect(kg(45).isHeavierThan(kg(40))).toBe(true);
    expect(kg(40).isHeavierThan(kg(40))).toBe(false);
    expect(kg(40).equals(kg(40))).toBe(true);
    expect(kg(40).equals(kg(41))).toBe(false);
  });

  it('has a zero', () => {
    expect(Weight.zero.grams).toBe(0);
  });
});
