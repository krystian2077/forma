import { err, ok, type Result } from './Result';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

export interface DurationParts {
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
}

export class Duration {
  private constructor(readonly seconds: number) {}

  static fromSeconds(seconds: number): Result<Duration, 'InvalidDuration'> {
    const isValid = Number.isSafeInteger(seconds) && seconds >= 0;
    return isValid ? ok(new Duration(seconds)) : err('InvalidDuration');
  }

  static fromMinutes(minutes: number): Result<Duration, 'InvalidDuration'> {
    return Duration.fromSeconds(minutes * SECONDS_PER_MINUTE);
  }

  plus(other: Duration): Duration {
    return new Duration(this.seconds + other.seconds);
  }

  minus(other: Duration): Duration {
    return new Duration(Math.max(0, this.seconds - other.seconds));
  }

  toParts(): DurationParts {
    return {
      hours: Math.floor(this.seconds / SECONDS_PER_HOUR),
      minutes: Math.floor((this.seconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE),
      seconds: this.seconds % SECONDS_PER_MINUTE,
    };
  }

  equals(other: Duration): boolean {
    return this.seconds === other.seconds;
  }
}
