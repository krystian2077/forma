interface ApiUrlSources {
  readonly configured: string | undefined;
  /** Where Metro serves the bundle from; present only during development. */
  readonly devServer: string | undefined;
}

const API_PORT = 8000;
const LOCAL_HOST = /^(localhost|\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/;

/**
 * During development the API runs on the computer that serves the bundle, and the phone has
 * already reached that computer. A tunnel forwards Metro only, so it needs an explicit address.
 */
export function apiUrl({ configured, devServer }: ApiUrlSources): string | undefined {
  if (configured) return configured;
  const host = LOCAL_HOST.exec(devServer ?? '')?.[1];
  return host && `http://${host}:${API_PORT}`;
}
