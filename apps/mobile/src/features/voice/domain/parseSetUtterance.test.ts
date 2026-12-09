import { parseSetUtterance, type Heard } from './parseSetUtterance';

const set = (
  grams: number | null,
  reps: number | null,
  more: Partial<Heard & { kind: 'set' }> = {},
) => ({
  kind: 'set',
  grams,
  reps,
  bare: null,
  side: null,
  isWarmup: false,
  confidence: 'high',
  ...more,
});

describe('a set said aloud', () => {
  it.each([
    ['sześćdziesiąt na dziesięć', 60_000, 10],
    ['60 na 10', 60_000, 10],
    ['sto na pięć', 100_000, 5],
    ['dwadzieścia dwa i pół na osiem', 22_500, 8],
    ['22,5 na 8', 22_500, 8],
    ['czterdzieści pięć na dwanaście', 45_000, 12],
    ['sto dwadzieścia pięć na trzy', 125_000, 3],
    ['siedemnaście przecinek pięć na piętnaście', 17_500, 15],
    ['półtora na dwadzieścia', 1500, 20],
    ['60 x 10', 60_000, 10],
    ['60 × 10', 60_000, 10],
    ['60x10', 60_000, 10],
  ])('"%s" is the weight on the reps', (text, grams, reps) => {
    expect(parseSetUtterance(text)).toEqual(set(grams, reps));
  });

  it.each([
    ['sześćdziesiąt kilo dziesięć powtórzeń', 60_000, 10],
    ['60 kg 10 powtórzeń', 60_000, 10],
    ['dziesięć powtórzeń sześćdziesiąt kilogramów', 60_000, 10],
    ['osiem powtórzeń 50 kg', 50_000, 8],
    ['sześćdziesiąt kilo na dziesięć', 60_000, 10],
    ['sześćdziesiąt kilo razy dziesięć', 60_000, 10],
    ['60 kilo, 10 razy', 60_000, 10],
    ['osiem razy sześćdziesiąt kilo', 60_000, 8],
    ['pięćdziesiąt kilogramy na dwanaście powtórzenia', 50_000, 12],
    ['32 kg 6 powt', 32_000, 6],
  ])('"%s" names what each number is', (text, grams, reps) => {
    expect(parseSetUtterance(text)).toEqual(set(grams, reps));
  });

  it.each([
    ['sześćdziesiąt razy dziesięć', 60_000, 10],
    ['60 razy 10', 60_000, 10],
  ])('"%s": "razy" between two numbers joins the weight and the reps', (text, grams, reps) => {
    expect(parseSetUtterance(text)).toEqual(set(grams, reps));
  });

  it.each([
    ['sześćdziesiąt kilo dziesięć', 60_000, 10],
    ['dziesięć powtórzeń sześćdziesiąt', 60_000, 10],
  ])('"%s": one named number tells what the other is, less surely', (text, grams, reps) => {
    expect(parseSetUtterance(text)).toEqual(set(grams, reps, { confidence: 'low' }));
  });

  it.each([
    ['dwanaście powtórzeń', null, 12],
    ['12 razy', null, 12],
    ['dwanaście razy', null, 12],
    ['osiem powtórzeń', null, 8],
  ])('"%s" is reps alone', (text, grams, reps) => {
    expect(parseSetUtterance(text)).toEqual(set(grams, reps));
  });

  it.each([
    ['sześćdziesiąt kilo', 60_000],
    ['22 i pół kilograma', 22_500],
  ])('"%s" is a weight alone', (text, grams) => {
    expect(parseSetUtterance(text)).toEqual(set(grams, null));
  });

  it.each([
    ['dwanaście', 12],
    ['15', 15],
    ['dwadzieścia dwa i pół', 22.5],
  ])('"%s" is a number nobody named', (text, bare) => {
    expect(parseSetUtterance(text)).toEqual(set(null, null, { bare, confidence: 'low' }));
  });

  it.each([
    ['lewa sześćdziesiąt na dziesięć', 'left'],
    ['na lewą sześćdziesiąt na dziesięć', 'left'],
    ['sześćdziesiąt na dziesięć lewą ręką', 'left'],
    ['prawa 60 na 10', 'right'],
    ['sześćdziesiąt na dziesięć prawą nogą', 'right'],
    ['na prawą stronę 60 na 10', 'right'],
  ] as const)('"%s" is one side', (text, side) => {
    expect(parseSetUtterance(text)).toEqual(set(60_000, 10, { side }));
  });

  it.each([
    'rozgrzewka czterdzieści na dziesięć',
    'czterdzieści na dziesięć rozgrzewkowa',
    'rozgrzewkowa seria 40 na 10',
    'na rozgrzewkę czterdzieści na dziesięć',
  ])('"%s" is a warm-up set', (text) => {
    expect(parseSetUtterance(text)).toEqual(set(40_000, 10, { isWarmup: true }));
  });

  it.each([
    'zapisz sześćdziesiąt na dziesięć',
    'seria sześćdziesiąt na dziesięć',
    'no to sześćdziesiąt na dziesięć',
    'yyy sześćdziesiąt na dziesięć',
    'Sześćdziesiąt na dziesięć.',
    'sześćdziesiąt na dziesięć proszę',
  ])('"%s" leaves out the words around the set', (text) => {
    expect(parseSetUtterance(text)).toEqual(set(60_000, 10));
  });

  it.each([
    'tak samo',
    'Tak samo.',
    'jak poprzednio',
    'to samo',
    'jak ostatnio',
    'jeszcze raz to samo',
  ])('"%s" repeats the set before', (text) => {
    expect(parseSetUtterance(text)).toEqual({ kind: 'repeat' });
  });

  it.each(['pomiń', 'pomiń ćwiczenie', 'Pomiń to ćwiczenie'])('"%s" skips the exercise', (text) => {
    expect(parseSetUtterance(text)).toEqual({ kind: 'skip' });
  });

  it.each([
    ['', 'nothing was heard'],
    ['dzień dobry', 'no number'],
    ['sześćdziesiąt dziesięć', 'two numbers that nothing joins'],
    ['60 10', 'two numbers that nothing joins'],
    ['sześćdziesiąt na dziesięć na osiem', 'three numbers'],
    ['sześćdziesiąt kilo dziesięć kilo', 'two weights'],
    ['dziesięć powtórzeń dwanaście razy', 'two counts of reps'],
    ['sześćdziesiąt na dziesięć i pół', 'half a rep'],
    ['sześćdziesiąt na zero', 'no reps'],
    ['zero na dziesięć', 'no weight'],
    ['tysiąc na dziesięć', 'a word that is no number'],
    ['dwa tysiące na pięć', 'more than the keys take'],
    ['1000 na 5', 'more than the keys take'],
    ['60 na 1000', 'more reps than the keys take'],
    ['20,125 na 10', 'less than ten grams'],
    ['tak samo sześćdziesiąt na dziesięć', 'a repeat with numbers'],
    ['lewa prawa sześćdziesiąt na dziesięć', 'both sides'],
  ])('"%s" is not clear (%s)', (text) => {
    expect(parseSetUtterance(text)).toEqual({ kind: 'unclear' });
  });
});
