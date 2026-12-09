import { readNumbers, tokensOf } from './polishNumbers';

const numbersIn = (text: string) =>
  readNumbers(tokensOf(text)).flatMap((item) => (item.kind === 'number' ? [item.value] : []));

describe('Polish numbers said aloud', () => {
  it.each([
    ['zero', 0],
    ['jeden', 1],
    ['jedna', 1],
    ['dwa', 2],
    ['dwie', 2],
    ['dwóch', 2],
    ['trzy', 3],
    ['cztery', 4],
    ['pięć', 5],
    ['pięciu', 5],
    ['sześć', 6],
    ['siedem', 7],
    ['osiem', 8],
    ['ośmiu', 8],
    ['dziewięć', 9],
    ['dziesięć', 10],
    ['dziesięciu', 10],
    ['jedenaście', 11],
    ['dwanaście', 12],
    ['dwunastu', 12],
    ['piętnaście', 15],
    ['dziewiętnaście', 19],
    ['dwadzieścia', 20],
    ['trzydzieści', 30],
    ['czterdzieści', 40],
    ['pięćdziesiąt', 50],
    ['sześćdziesiąt', 60],
    ['siedemdziesiąt', 70],
    ['osiemdziesiąt', 80],
    ['dziewięćdziesiąt', 90],
    ['sto', 100],
    ['dwieście', 200],
    ['trzysta', 300],
  ])('%s is %d', (text, value) => {
    expect(numbersIn(text)).toEqual([value]);
  });

  it.each([
    ['dwadzieścia dwa', 22],
    ['czterdzieści pięć', 45],
    ['sto dwadzieścia pięć', 125],
    ['sto dziesięć', 110],
    ['dwieście dwadzieścia', 220],
    ['sto pięć', 105],
  ])('%s is %d, one number of many words', (text, value) => {
    expect(numbersIn(text)).toEqual([value]);
  });

  it.each([
    ['dwa i pół', 2.5],
    ['dwadzieścia dwa i pół', 22.5],
    ['półtora', 1.5],
    ['sto dwanaście i pół', 112.5],
    ['jeden i ćwierć', 1.25],
    ['dwadzieścia przecinek pięć', 20.5],
    ['siedemnaście przecinek dwadzieścia pięć', 17.25],
    ['dziesięć przecinek zero pięć', 10.05],
  ])('%s is %d, with a part of a kilogram', (text, value) => {
    expect(numbersIn(text)).toEqual([value]);
  });

  it.each([
    ['60', 60],
    ['22,5', 22.5],
    ['22.5', 22.5],
    ['62 i pół', 62.5],
    ['60kg', 60],
  ])('%s, as digits from the recognizer, is %d', (text, value) => {
    expect(numbersIn(text)).toEqual([value]);
  });

  it('keeps apart numbers that cannot be one', () => {
    expect(numbersIn('sześćdziesiąt dziesięć')).toEqual([60, 10]);
    expect(numbersIn('dwadzieścia pięć osiem')).toEqual([25, 8]);
    expect(numbersIn('pięć sześć')).toEqual([5, 6]);
  });

  it('reads words without Polish letters too', () => {
    expect(numbersIn('szescdziesiat na dziesiec')).toEqual([60, 10]);
  });

  it('marks the words around the numbers', () => {
    expect(
      readNumbers(tokensOf('Sześćdziesiąt kilo, na dziesięć!')).map(({ kind }) => kind),
    ).toEqual(['number', 'word', 'word', 'number']);
  });
});
