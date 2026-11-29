import type { Clock } from '@/core/application/Clock';
import type { ErrorReporter } from '@/core/application/ErrorReporter';
import type { Haptics } from '@/core/application/Haptics';

/** What any screen may ask for. Features bring their own contexts, which avoids import cycles. */
export interface Container {
  readonly clock: Clock;
  readonly haptics: Haptics;
  readonly errors: ErrorReporter;
}
