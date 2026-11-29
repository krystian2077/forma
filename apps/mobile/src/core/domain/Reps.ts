import { err, ok, type Result } from './Result';

const MAX_REPS = 999;

export class Reps {
  private constructor(readonly count: number) {}

  static of(count: number): Result<Reps, 'InvalidReps'> {
    const isValid = Number.isInteger(count) && count >= 0 && count <= MAX_REPS;
    return isValid ? ok(new Reps(count)) : err('InvalidReps');
  }

  equals(other: Reps): boolean {
    return this.count === other.count;
  }
}
