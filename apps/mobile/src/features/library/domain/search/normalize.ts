const ACCENTS = /[̀-ͯ]/g;

/** What people type on a phone: no accents, no punctuation, one space between words. */
export const normalize = (text: string): string =>
  text
    .toLowerCase()
    // The only Polish letter that is not a base letter with an accent.
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(ACCENTS, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const compact = (normalized: string): string => normalized.replaceAll(' ', '');
