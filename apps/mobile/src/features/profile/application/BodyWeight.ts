import type { Measurement } from '../domain/bodyWeight';
import type { Circumference, Part } from '../domain/circumference';

export interface BodyWeight {
  /** The oldest first. */
  all(): readonly Measurement[];
  /** One measurement a day: the second one corrects the first. */
  save(date: string, grams: number): void;
  /** The oldest first. */
  circumferences(): readonly Circumference[];
  /** One a day for a part; null takes it back. */
  measure(date: string, part: Part, mm: number | null): void;
  subscribe(listener: () => void): () => void;
}
