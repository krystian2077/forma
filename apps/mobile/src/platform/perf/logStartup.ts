let isLogged = false;

interface StartupPerformance {
  readonly rnStartupTiming?: { readonly startTime?: number | null };
}

/** Development-only: time from React Native start to the first ready screen (docs/18 §3). */
export function logStartup(): void {
  if (!__DEV__ || isLogged) return;
  isLogged = true;
  // performance.now() counts from device boot, so it means nothing without the start mark.
  const start = (performance as StartupPerformance).rnStartupTiming?.startTime;
  const elapsed =
    typeof start === 'number' ? `${Math.round(performance.now() - start)} ms` : 'unknown';
  // eslint-disable-next-line no-console -- the measurement is meant for the Metro terminal
  console.info(`[perf] first screen ready after ${elapsed}`);
}
