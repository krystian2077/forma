export type PluralForm = 'one' | 'few' | 'many';

const isBetween = (value: number, from: number, to: number): boolean =>
  value >= from && value <= to;

/** 1 seria, 2 serie, 5 serii, 22 serie. By hand: Hermes does not promise `Intl.PluralRules`. */
export function pluralForm(count: number, language: string): PluralForm {
  if (count === 1) return 'one';
  if (language !== 'pl') return 'many';
  const isTeen = isBetween(count % 100, 12, 14);
  return isBetween(count % 10, 2, 4) && !isTeen ? 'few' : 'many';
}
