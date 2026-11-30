import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import type { SettingsStore } from '../application/SettingsStore';
import type { SettingKey, SettingValue } from '../domain/registry';

const SettingsContext = createContext<SettingsStore | null>(null);

interface SettingsProviderProps {
  readonly store: SettingsStore;
  readonly children: ReactNode;
}

export const SettingsProvider = ({ store, children }: SettingsProviderProps) => (
  <SettingsContext value={store}>{children}</SettingsContext>
);

export function useSettings(): SettingsStore {
  const store = useContext(SettingsContext);
  if (!store) throw new Error('useSettings needs a SettingsProvider above');
  return store;
}

/** For screens that show many switches at once. */
export function useSettingsVersion(): void {
  const store = useSettings();
  useSyncExternalStore(store.subscribe, store.version);
}

/** Renders again only when this one setting changes. */
export function useSetting<Key extends SettingKey>(
  key: Key,
): [SettingValue<Key>, (value: SettingValue<Key>) => void] {
  const store = useSettings();
  const value = useSyncExternalStore(store.subscribe, () => store.get(key));
  const change = useCallback((next: SettingValue<Key>) => store.set(key, next), [store, key]);
  return [value, change];
}
