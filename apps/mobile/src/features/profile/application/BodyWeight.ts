import type { Measurement } from '../domain/bodyWeight';

export interface BodyWeight {
  /** The oldest first. */
  all(): readonly Measurement[];
  /** One measurement a day: the second one corrects the first. */
  save(date: string, grams: number): void;
  subscribe(listener: () => void): () => void;
}
