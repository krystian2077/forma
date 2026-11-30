const plain = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export interface Searchable {
  readonly title: string;
  /** Other words people use for it, separated by commas. */
  readonly synonyms: string;
}

/** Every typed word has to begin some word of the title or of its synonyms. */
export function matches({ title, synonyms }: Searchable, query: string): boolean {
  const words = plain(`${title},${synonyms}`).split(/[\s,.()„”"]+/);
  const typed = plain(query).split(/\s+/).filter(Boolean);
  return typed.length > 0 && typed.every((one) => words.some((word) => word.startsWith(one)));
}

/** Where the typed text lies in the title, to mark it; null when only a synonym matched. */
export function highlight(title: string, query: string): readonly [string, string, string] | null {
  const typed = plain(query);
  const start = typed ? plain(title).indexOf(typed) : -1;
  if (start < 0) return null;
  const end = start + typed.length;
  return [title.slice(0, start), title.slice(start, end), title.slice(end)];
}
