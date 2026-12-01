/** Measures of a Polish kitchen: how they are written, read and inflected. */
interface Forms {
  readonly one: string;
  readonly few: string;
  readonly many: string;
  /** "pół łyżki", "1½ łyżki". */
  readonly part: string;
}

const FORMS: readonly (readonly [RegExp, Forms])[] = [
  [/^łyżecz/i, { one: 'łyżeczka', few: 'łyżeczki', many: 'łyżeczek', part: 'łyżeczki' }],
  [/^łyż/i, { one: 'łyżka', few: 'łyżki', many: 'łyżek', part: 'łyżki' }],
  [/^szkl/i, { one: 'szklanka', few: 'szklanki', many: 'szklanek', part: 'szklanki' }],
  [/^sztu/i, { one: 'sztuka', few: 'sztuki', many: 'sztuk', part: 'sztuki' }],
  [/^ząb/i, { one: 'ząbek', few: 'ząbki', many: 'ząbków', part: 'ząbka' }],
  [/^szczyp/i, { one: 'szczypta', few: 'szczypty', many: 'szczypt', part: 'szczypty' }],
  [/^plast/i, { one: 'plaster', few: 'plastry', many: 'plastrów', part: 'plastra' }],
  [/^garś|^garśc/i, { one: 'garść', few: 'garści', many: 'garści', part: 'garści' }],
  [/^pusz/i, { one: 'puszka', few: 'puszki', many: 'puszek', part: 'puszki' }],
  [/^kost/i, { one: 'kostka', few: 'kostki', many: 'kostek', part: 'kostki' }],
  [/^opakow/i, { one: 'opakowanie', few: 'opakowania', many: 'opakowań', part: 'opakowania' }],
];

const THOUSAND = 1000;

/** "łyżka" by twos is "łyżki"; a unit nobody knows stays as it was written. */
export function unitFor(unit: string, qty: number): string {
  const forms = FORMS.find(([pattern]) => pattern.test(unit))?.[1];
  if (!forms) return unit;
  if (qty % THOUSAND !== 0) return forms.part;
  const count = qty / THOUSAND;
  if (count === 1) return forms.one;
  const [tens, ones] = [count % 100, count % 10];
  return ones >= 2 && ones <= 4 && (tens < 12 || tens > 14) ? forms.few : forms.many;
}

const isSingular = (word: string): boolean => FORMS.some(([, { one }]) => one === word);

const SIGNS: Readonly<Record<string, number>> = {
  '½': 1 / 2,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '¼': 1 / 4,
  '¾': 3 / 4,
  '⅛': 1 / 8,
};
const GLYPHS: readonly (readonly [number, string])[] = [
  [125, '⅛'],
  [250, '¼'],
  [500, '½'],
  [750, '¾'],
];

/** "1½"; null when a decimal says it better. */
export function fractionText(qty: number): string | null {
  const whole = Math.floor(qty / THOUSAND);
  const glyph = GLYPHS.find(([part]) => part === qty % THOUSAND)?.[1];
  return glyph ? `${whole > 0 ? whole : ''}${glyph}` : null;
}

const decimal = (value: number): string => String(Math.round(value * THOUSAND) / THOUSAND);
const WORDS: Readonly<Record<string, number>> = {
  pół: 0.5,
  półtora: 1.5,
  półtorej: 1.5,
  ćwierć: 0.25,
};

/** Everything a person may write for a number becomes a number: "1 1/2", "½", "pół", "2-3". */
export function plainNumbers(line: string): string {
  const text = line
    .replace(/(\d+)?\s*([½⅓⅔¼¾⅛])/g, (_, whole: string | undefined, sign: string) =>
      decimal(Number(whole ?? 0) + (SIGNS[sign] ?? 0)),
    )
    .replace(/(\d+)\s+(\d+)\s*\/\s*([1-9]\d*)/g, (...[, whole, over, under]: string[]) =>
      decimal(Number(whole) + Number(over) / Number(under)),
    )
    // Of "2-3" the larger one: too little cannot be taken back out of a shop.
    .replace(/\d+(?:[.,]\d+)?\s*[-–—]\s*(\d+(?:[.,]\d+)?)(?=\s|$)/g, '$1')
    .replace(
      /(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)(?=\s*(?:kg|dag|ml|g|l)\b)/gi,
      (_, times: string, each: string) => decimal(Number(times) * Number(each.replace(',', '.'))),
    );
  const [first = '', ...rest] = text.split(/\s+/);
  const word = WORDS[first.toLowerCase()];
  if (word !== undefined && rest.length > 0) return [decimal(word), ...rest].join(' ');
  return isSingular(first.toLowerCase()) && rest.length > 0 ? `1 ${text}` : text;
}
