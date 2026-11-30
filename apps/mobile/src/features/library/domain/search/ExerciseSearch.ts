import type { Exercise } from '../Exercise';
import { compact, normalize } from './normalize';
import { isWithin, overlap, trigrams } from './similarity';

export type Match =
  | { readonly kind: 'sure'; readonly exercise: Exercise }
  /** The likeliest first. */
  | { readonly kind: 'unsure'; readonly candidates: readonly Exercise[] }
  | { readonly kind: 'unknown' };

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
// Between two equal matches the name in the list wins over an alias nobody sees.
const IN_NAME = 50;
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

type Near = (typed: string, word: string) => boolean;

/** Names repeat the same words ("wyciskanie"), so each pair is compared once per query. */
function createMemory(): Near {
  const answers = new Map<string, boolean>();
  return (typed, word) => {
    const limit = allowedTypos(typed);
    // Most words differ too much in length to be worth remembering.
    if (Math.abs(typed.length - word.length) > limit) return false;
    const pair = `${typed} ${word}`;
    const known = answers.get(pair);
    if (known !== undefined) return known;
    const answer = isWithin(typed, word, limit);
    answers.set(pair, answer);
    return answer;
  };
}

const everyWord = (query: Term, term: Term, matches: Near) =>
  query.words.every((typed) => term.words.some((word) => matches(typed, word)));

const startsWith: Near = (typed, word) => word.startsWith(typed);

function scoreLiteral(query: Term, term: Term): number {
  if (term.text === query.text) return EXACT;
  if (term.text.startsWith(query.text)) return STARTS;
  if (everyWord(query, term, startsWith)) return ALL_WORDS;
  return term.compact.includes(query.compact) ? INSIDE : 0;
}

function scoreLiterals(query: Term, terms: readonly Term[]): number {
  // The first term is the name.
  const scores = terms.map((term, index) => {
    const score = scoreLiteral(query, term);
    return score > 0 && index === 0 ? score + IN_NAME : score;
  });
  return Math.max(...scores);
}

function scoreTypos(query: Term, term: Term, near: Near): number {
  if (near(query.compact, term.compact)) return TYPO;
  if (everyWord(query, term, (typed, word) => startsWith(typed, word) || near(typed, word)))
    return TYPO;
  const similarity = overlap(query.trigrams, term.trigrams);
  return similarity >= SIMILAR_ENOUGH ? SIMILAR + similarity * 100 : 0;
}

/** Typos are looked for only where nothing matches as it is written. */
function scoreEntry(query: Term, terms: readonly Term[], near: Near): number {
  const literal = scoreLiterals(query, terms);
  return literal > 0 ? literal : Math.max(...terms.map((term) => scoreTypos(query, term, near)));
}

/** Prepared once for the whole library, so a keystroke costs only comparisons. */
export class ExerciseSearch {
  private readonly entries: readonly Entry[];

  constructor(private readonly exercises: readonly Exercise[]) {
    this.entries = exercises.map((exercise) => ({
      exercise,
      terms: [exercise.namePl, exercise.nameEn, ...exercise.aliases].map(toTerm),
    }));
  }

  /** Does anything match as it is written, without guessing at typos? */
  isExact(text: string): boolean {
    const query = toTerm(text);
    return this.entries.some(({ terms }) => scoreLiterals(query, terms) > 0);
  }

  /** In the order of the library. */
  readonly all = (): readonly Exercise[] => this.exercises;

  /** Which exercise somebody means by a name written elsewhere. */
  match(text: string): Match {
    const [first, second] = this.scored(text);
    if (!first) return { kind: 'unknown' };
    const isAlone = !second || second.score < ALL_WORDS;
    if (first.score >= EXACT || (first.score >= ALL_WORDS && isAlone))
      return { kind: 'sure', exercise: first.exercise };
    return {
      kind: 'unsure',
      candidates: [first, ...(second ? [second] : [])].map(({ exercise }) => exercise),
    };
  }

  /** The best first. An empty query lists everything, the most popular first. */
  find(text: string): readonly Exercise[] {
    return this.scored(text).map(({ exercise }) => exercise);
  }

  private scored(text: string) {
    const query = toTerm(text);
    const near = createMemory();
    const scored = this.entries.map(({ exercise, terms }) => ({
      exercise,
      score: scoreEntry(query, terms, near),
    }));
    return scored
      .filter(({ score }) => score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          b.exercise.popularity - a.exercise.popularity ||
          (a.exercise.key < b.exercise.key ? -1 : 1),
      );
  }
}
