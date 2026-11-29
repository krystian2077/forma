import { err, ok, type Result } from './Result';

const GRAMS_PER_KILOGRAM = 1000;
const GRAMS_PER_POUND = 453.59237;
// A gram is finer than 0.01 lb, so two decimals survive the round trip through grams.
const POUND_PRECISION = 100;

/** T-14: whole grams inside, so sums and record comparisons are exact. */
export class Weight {
  static readonly zero = new Weight(0);

  private constructor(readonly grams: number) {}

  static fromGrams(grams: number): Result<Weight, 'InvalidWeight'> {
    return Number.isSafeInteger(grams) && grams >= 0 ? ok(new Weight(grams)) : err('InvalidWeight');
  }

  static fromKilograms(kilograms: number): Result<Weight, 'InvalidWeight'> {
    return Weight.fromGrams(Math.round(kilograms * GRAMS_PER_KILOGRAM));
  }

  static fromPounds(pounds: number): Result<Weight, 'InvalidWeight'> {
    return Weight.fromGrams(Math.round(pounds * GRAMS_PER_POUND));
  }

  toKilograms(): number {
    return this.grams / GRAMS_PER_KILOGRAM;
  }

  toPounds(): number {
    return Math.round((this.grams / GRAMS_PER_POUND) * POUND_PRECISION) / POUND_PRECISION;
  }

  plus(other: Weight): Weight {
    return new Weight(this.grams + other.grams);
  }

  times(count: number): Weight {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error('Weight is multiplied by whole, non-negative counts only');
    }
    return new Weight(this.grams * count);
  }

  isHeavierThan(other: Weight): boolean {
    return this.grams > other.grams;
  }

  equals(other: Weight): boolean {
    return this.grams === other.grams;
  }
}
