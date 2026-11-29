export type Locale = 'pl' | 'en' | 'system';

export interface ProfileReader {
  /** Null until the profile arrives from the server. */
  locale(): Locale | null;
  subscribe(listener: () => void): () => void;
}
