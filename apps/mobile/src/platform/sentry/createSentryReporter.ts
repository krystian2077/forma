import type * as Sentry from '@sentry/react-native';

import type { ErrorReporter } from '@/core/application/ErrorReporter';

import { scrubEvent } from './scrubEvent';

interface SentryOptions {
  readonly dsn: string | undefined;
  /** Asked for every report, so switching it off works at once. */
  readonly isAllowed: () => boolean;
}

interface SentryReporter extends ErrorReporter {
  /** After the first frame: loading the SDK would delay it. */
  start(): void;
}

type ErrorEvent = Sentry.ErrorEvent;

/** Without a DSN (development, forks) nothing is loaded and nothing is sent. */
export function createSentryReporter({ dsn, isAllowed }: SentryOptions): SentryReporter {
  let sentry: typeof Sentry | null = null;

  return {
    start() {
      if (!dsn || sentry) return;
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only when used
      sentry = require('@sentry/react-native') as typeof Sentry;
      sentry.init({
        dsn,
        beforeSend: (event) =>
          isAllowed() ? ({ ...scrubEvent(event as object), type: undefined } as ErrorEvent) : null,
        beforeBreadcrumb: () => null,
        maxBreadcrumbs: 0,
        sendDefaultPii: false,
        enableAutoSessionTracking: false,
        enableAutoPerformanceTracing: false,
        attachScreenshot: false,
        attachViewHierarchy: false,
        // Native crashes never pass through `beforeSend`, so they could not be scrubbed.
        enableNativeCrashHandling: false,
        enableAppHangTracking: false,
        enableWatchdogTerminationTracking: false,
      });
    },
    report(error) {
      sentry?.captureException(error);
    },
  };
}
