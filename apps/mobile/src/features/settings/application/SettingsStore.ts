import { valueOf, type SettingKey, type SettingValue } from '../domain/registry';

export type StoredValue = boolean | number | string;

export interface SettingsRepository {
  readAll(): ReadonlyMap<string, unknown>;
  write(key: string, value: StoredValue): void;
  /** Somebody changed the stored settings, for example a pull from the server. */
  subscribe(listener: () => void): () => void;
}

/** Settings in memory, so reading one costs nothing, backed by a repository. */
export class SettingsStore {
  private values: ReadonlyMap<string, unknown>;
  private changes = 0;
  private readonly listeners = new Set<() => void>();
  private readonly stopListening: () => void;

  constructor(private readonly repository: SettingsRepository) {
    this.values = repository.readAll();
    this.stopListening = repository.subscribe(() => {
      this.values = repository.readAll();
      this.changes += 1;
      this.listeners.forEach((listener) => listener());
    });
  }

  get<Key extends SettingKey>(key: Key): SettingValue<Key> {
    return valueOf(key, this.values.get(key));
  }

  set<Key extends SettingKey>(key: Key, value: SettingValue<Key>): void {
    this.setRaw(key, value);
  }

  /** Switches of modules, whose keys this feature does not know. */
  getFlag(key: string): boolean | undefined {
    const value = this.values.get(key);
    return typeof value === 'boolean' ? value : undefined;
  }

  setFlag(key: string, value: boolean): void {
    this.setRaw(key, value);
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  readonly version = (): number => this.changes;

  close(): void {
    this.stopListening();
  }

  private setRaw(key: string, value: StoredValue): void {
    // An unchanged value must not travel to the server as an edit newer than a real one.
    if (this.values.get(key) !== value) this.repository.write(key, value);
  }
}
