import type { Exercise } from '../Exercise';
import { compact, normalize } from './normalize';
import { distance, overlap, trigrams } from './similarity';

interface Term {
  readonly text: string;
  readonly words: readonly string[];
  readonly compact: string;
  readonly trigrams: ReadonlySet<string>;
}

interface Entry {
  readonly exercise: Exercise;
  readonly terms: readonly Term[];
}

// Classes of matches, far enough apart that popularity never mixes them.
const EXACT = 1000;
const STARTS = 900;
const ALL_WORDS = 800;
const INSIDE = 700;
const TYPO = 600;
const SIMILAR = 300;

const SIMILAR_ENOUGH = 0.5;
const SHORTEST_FOR_TYPOS = 4;
const SHORTEST_FOR_TWO_TYPOS = 8;

const toTerm = (raw: string): Term => {
  const text = normalize(raw);
  const joined = compact(text);
  return { text, words: text.split(' '), compact: joined, trigrams: trigrams(joined) };
};

const allowedTypos = (word: string): number => {
  if (word.length < SHORTEST_FOR_TYPOS) return 0;
  return word.length < SHORTEST_FOR_TWO_TYPOS ? 1 : 2;
};

const isNear = (typed: string, word: string): boolean => {
  const allowed = allowedTypos(typed);
  // Two words of very different lengths cannot be near: skip the expensive comparison.
  if (Math.abs(typed.length - word.length) > allowed) return false;
  return distance(typed, word) <= allowed;
};

const everyWord = (query: Term, term: Term, matches: (typed: string, word: string) => boolean) =>
  query.words.every((typed) => term.words.some((word) => matches(typed, word)));

function scoreTerm(query: Term, term: Term): number {
  if (term.text === query.text) return EXACT;
  if (term.text.startsWith(query.text)) return STARTS;
  if (everyWord(query, term, (typed, word) => word.startsWith(typed))) return ALL_WORDS;
  if (term.compact.includes(query.compact)) return INSIDE;
  if (isNear(query.compact, term.compact)) return TYPO;
  if (everyWord(query, term, (typed, word) => word.startsWith(typed) || isNear(typed, word)))
    return TYPO;
  const similarity = overlap(query.trigrams, term.trigrams);
  return similarity >= SIMILAR_ENOUGH ? SIMILAR + similarity * 100 : 0;
}

/** Prepared once for the whole library, so a keystroke costs only comparisons. */
export class ExerciseSearch {
  private readonly entries: readonly Entry[];

  constructor(exercises: readonly Exercise[]) {
    this.entries = exercises.map((exercise) => ({
      exercise,
      terms: [exercise.namePl, exercise.nameEn, ...exercise.aliases].map(toTerm),
    }));
  }

  /** The best first. An empty query lists everything, the most popular first. */
  find(text: string): readonly Exercise[] {
    const query = toTerm(text);
    const scored = this.entries.map(({ exercise, terms }) => ({
      exercise,
      score: Math.max(...terms.map((term) => scoreTerm(query, term))),
    }));
    return scored
      .filter(({ score }) => score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          b.exercise.popularity - a.exercise.popularity ||
          (a.exercise.key < b.exercise.key ? -1 : 1),
      )
      .map(({ exercise }) => exercise);
  }
}
