import { fractionText, plainNumbers, unitFor } from './measure';

it.each([
  ['łyżki', 1000, 'łyżka'],
  ['łyżka', 2000, 'łyżki'],
  ['łyżka', 5000, 'łyżek'],
  ['łyżka', 12_000, 'łyżek'],
  ['łyżka', 22_000, 'łyżki'],
  ['łyżka', 500, 'łyżki'],
  ['łyżek', 1500, 'łyżki'],
  ['łyżeczek', 1000, 'łyżeczka'],
  ['szklanki', 250, 'szklanki'],
  ['ząbki', 1000, 'ząbek'],
  ['ząbki', 500, 'ząbka'],
  ['sztuk', 4000, 'sztuki'],
  ['garść', 5000, 'garści'],
  ['opakowanie', 2000, 'opakowania'],
  ['g', 5000, 'g'],
  ['szt.', 5000, 'szt.'],
  ['', 2000, ''],
])('"%s" by %s is "%s"', (unit, qty, expected) => {
  expect(unitFor(unit, qty)).toBe(expected);
});

it.each([
  [125, '⅛'],
  [250, '¼'],
  [500, '½'],
  [1500, '1½'],
  [2750, '2¾'],
  [1000, null],
  [333, null],
])('%s is written %s', (qty, text) => {
  expect(fractionText(qty)).toBe(text);
});

it.each([
  ['pół szklanki mleka', '0.5 szklanki mleka'],
  ['Półtorej łyżki oliwy', '1.5 łyżki oliwy'],
  ['ćwierć kostki masła', '0.25 kostki masła'],
  ['1 1/2 szklanki mleka', '1.5 szklanki mleka'],
  ['⅔ szklanki mąki', '0.667 szklanki mąki'],
  ['1½ łyżki', '1.5 łyżki'],
  ['2-3 ząbki czosnku', '3 ząbki czosnku'],
  ['2 x 150 g piersi', '300 g piersi'],
  ['łyżka masła', '1 łyżka masła'],
  ['szczypta soli', '1 szczypta soli'],
  ['pół', 'pół'],
  ['łyżka', 'łyżka'],
  ['Sól do smaku', 'Sól do smaku'],
  ['1/0 szklanki', '1/0 szklanki'],
])('"%s" is read as "%s"', (line, text) => {
  expect(plainNumbers(line)).toBe(text);
});
