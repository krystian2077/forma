import type { SettingsRepository, StoredValue } from '../application/SettingsStore';

/** Before signing in there is no account to keep settings in. Also the fake of the tests. */
export function createMemorySettingsRepository(
  initial: Readonly<Record<string, unknown>> = {},
): SettingsRepository {
  const values = new Map<string, unknown>(Object.entries(initial));
  const listeners = new Set<() => void>();
  return {
    readAll: () => new Map(values),
    write(key: string, value: StoredValue) {
      values.set(key, value);
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
