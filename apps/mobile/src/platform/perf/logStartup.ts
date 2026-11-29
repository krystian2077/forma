let isLogged = false;

/** Development-only: time from JS start to the first ready screen (docs/18 §3). */
export function logStartup(): void {
  if (!__DEV__ || isLogged) return;
  isLogged = true;
  // eslint-disable-next-line no-console -- the measurement is meant for the Metro terminal
  console.info(`[perf] first screen ready after ${Math.round(performance.now())} ms`);
}
