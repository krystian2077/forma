import { createSentryReporter } from './createSentryReporter';

const mockInit = jest.fn();
const mockCapture = jest.fn();
jest.mock('@sentry/react-native', () => ({
  init: (options: unknown) => mockInit(options),
  captureException: (error: unknown) => mockCapture(error),
}));

interface InitOptions {
  readonly beforeSend: (event: object) => object | null;
  readonly beforeBreadcrumb: () => unknown;
}

const optionsOf = () => mockInit.mock.calls[0]?.[0] as InitOptions & Record<string, unknown>;
const event = { message: 'Ada', user: { email: 'ada@example.com' } };

describe('the Sentry reporter', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does nothing without a DSN', () => {
    const reporter = createSentryReporter({ dsn: undefined, isAllowed: () => true });
    reporter.start();
    reporter.report(new Error('x'));
    expect(mockInit).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('reports only after it was started, and starts once', () => {
    const reporter = createSentryReporter({ dsn: 'dsn', isAllowed: () => true });
    reporter.report(new Error('early'));
    reporter.start();
    reporter.start();
    const error = new Error('x');
    reporter.report(error);
    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(mockCapture.mock.calls).toEqual([[error]]);
  });

  it('scrubs every event, keeps no breadcrumbs and no native reports', () => {
    createSentryReporter({ dsn: 'dsn', isAllowed: () => true }).start();
    const options = optionsOf();
    expect(JSON.stringify(options.beforeSend(event))).not.toMatch(/Ada|ada@/);
    expect(options.beforeBreadcrumb()).toBeNull();
    expect(options).toMatchObject({
      sendDefaultPii: false,
      enableNativeCrashHandling: false,
      enableAutoSessionTracking: false,
      attachScreenshot: false,
    });
  });

  it('obeys the switch at once', () => {
    let isAllowed = true;
    createSentryReporter({ dsn: 'dsn', isAllowed: () => isAllowed }).start();
    expect(optionsOf().beforeSend(event)).not.toBeNull();
    isAllowed = false;
    expect(optionsOf().beforeSend(event)).toBeNull();
  });
});
