import { parsePlan, type ParsedDay, type ParsedExercise } from './parsePlan';

const said = ({ name, amount, grams }: ParsedExercise) => {
  const each = amount?.reps
    ? amount.reps[0] === amount.reps[1]
      ? amount.reps[0]
      : amount.reps.join('-')
    : `${amount?.durationS}s`;
  return [name, amount ? `${amount.sets}x${each}` : '', grams === null ? '' : `${grams / 1000}kg`]
    .filter(Boolean)
    .join(' | ');
};
const told = (days: readonly ParsedDay[]) =>
  days.map(
    ({ name, weekdays, exercises }) =>
      `${weekdays.join('')} ${name}: ${exercises.map(said).join('; ')}`,
  );

it('reads the plan from the mockup', () => {
  const text = `Pn – góra
lat pulldown 3x10 45kg
wiosłowanie hantlem 3x12
wycisk na barki 3x8

Wt – nogi
rdl 3x8 50
hip thrust maszyna 4x10`;
  expect(told(parsePlan(text))).toEqual([
    '1 Góra: lat pulldown | 3x10 | 45kg; wiosłowanie hantlem | 3x12; wycisk na barki | 3x8',
    '2 Nogi: rdl | 3x8 | 50kg; hip thrust maszyna | 4x10',
  ]);
});

describe('a line of an exercise', () => {
  it.each([
    ['przysiad 3x10', 'przysiad | 3x10'],
    ['przysiad 3 x 10', 'przysiad | 3x10'],
    ['przysiad 3×10', 'przysiad | 3x10'],
    ['przysiad 3*10', 'przysiad | 3x10'],
    ['Przysiad 3X10', 'Przysiad | 3x10'],
    ['przysiad 4x8-12', 'przysiad | 4x8-12'],
    ['przysiad 4 x 8 – 12', 'przysiad | 4x8-12'],
    ['przysiad 4x12-8', 'przysiad | 4x8-12'],
    ['przysiad 3 serie po 10', 'przysiad | 3x10'],
    ['przysiad 3 serie 10 powtórzeń', 'przysiad | 3x10'],
    ['przysiad 4 serie po 8-12 powt.', 'przysiad | 4x8-12'],
    ['przysiad 10,10,8', 'przysiad | 3x8-10'],
    ['przysiad 12/10/8/6', 'przysiad | 4x6-12'],
    ['przysiad 3x10 45kg', 'przysiad | 3x10 | 45kg'],
    ['przysiad 3x10 45 kg', 'przysiad | 3x10 | 45kg'],
    ['przysiad 3x10 45', 'przysiad | 3x10 | 45kg'],
    ['przysiad 3x10 @45', 'przysiad | 3x10 | 45kg'],
    ['przysiad 3x10 - 42,5kg', 'przysiad | 3x10 | 42.5kg'],
    ['przysiad 3x10 - 42 kg', 'przysiad | 3x10 | 42kg'],
    ['przysiad 3x10 (60kg)', 'przysiad | 3x10 | 60kg'],
    ['przysiad 3x10 po 60 kg', 'przysiad | 3x10 | 60kg'],
    ['przysiad 60kg 3x10', 'przysiad | 3x10 | 60kg'],
    ['przysiad 3x10 powt. 60kg', 'przysiad | 3x10 | 60kg'],
    ['przysiad: 3x10', 'przysiad | 3x10'],
    ['przysiad - 3x10', 'przysiad | 3x10'],
    ['- przysiad 3x10', 'przysiad | 3x10'],
    ['• przysiad 3x10', 'przysiad | 3x10'],
    ['1. przysiad 3x10', 'przysiad | 3x10'],
    ['2) przysiad 3x10', 'przysiad | 3x10'],
    ['* przysiad 3x10', 'przysiad | 3x10'],
    ['plank 3x30s', 'plank | 3x30s'],
    ['plank 3 x 45 sek', 'plank | 3x45s'],
    ['plank 3x1 min', 'plank | 3x60s'],
    ['przysiad 3x10 sztanga', 'przysiad | 3x10'],
    ['przysiad 99x500', 'przysiad | 20x100'],
    ['przysiad 3x10 0kg', 'przysiad | 3x10'],
    ['przysiad', 'przysiad'],
    ['przysiad 60 kg', 'przysiad | 60kg'],
    ['ściąganie drążka 3x12', 'ściąganie drążka | 3x12'],
  ])('%s', (line, expected) => {
    expect(told(parsePlan(line))).toEqual([` : ${expected}`]);
  });

  it.each(['', '   ', '12.05.2026', '---', '3x10', '+48 600 100 200'])('%j is not one', (line) => {
    expect(parsePlan(line)).toEqual([]);
  });
});

describe('the beginning of a day', () => {
  it.each([
    ['Pn – góra', '1 Góra'],
    ['Pn - góra', '1 Góra'],
    ['pon: góra', '1 Góra'],
    ['Poniedziałek: góra', '1 Góra'],
    ['PONIEDZIAŁEK', '1 '],
    ['wtorek nogi', '2 Nogi'],
    ['Śr. plecy', '3 Plecy'],
    ['środa', '3 '],
    ['sroda - nogi', '3 Nogi'],
    ['Czw – push', '4 Push'],
    ['piątek: pull', '5 Pull'],
    ['sb', '6 '],
    ['niedziela', '7 '],
    ['Pn i czw – góra', '14 Góra'],
    ['pn, śr, pt: full body', '135 Full body'],
    ['Pn/Czw góra', '14 Góra'],
    ['Dzień 1', ' Dzień 1'],
    ['dzień 2 - nogi', ' Dzień 2 - nogi'],
    ['Trening A', ' Trening A'],
    ['Day 1:', ' Day 1'],
    ['Mon – upper', '1 Upper'],
    ['Tue and Fri: legs', '25 Legs'],
    ['Wednesday', '3 '],
    ['thurs, sat - push', '46 Push'],
    ['Sun', '7 '],
    ['Góra:', ' Góra'],
    ['Nogi i pośladki:', ' Nogi i pośladki'],
    ['## nie', ' '],
  ])('%s', (line, expected) => {
    const [day] = told(parsePlan(`${line}\nprzysiad 3x10`));
    if (line.startsWith('##')) expect(day).toContain('przysiad');
    else expect(day).toBe(`${expected}: przysiad | 3x10`);
  });

  it('is not an exercise that only sounds like one', () => {
    expect(told(parsePlan('ptaszki 3x12\npn\nsrogi wycisk 3x8'))).toEqual([
      ' : ptaszki | 3x12',
      '1 : srogi wycisk | 3x8',
    ]);
  });

  it('a line with sets is an exercise, whatever it begins with', () => {
    expect(told(parsePlan('Pt wyciskanie 3x8\nDzień 1 przysiad 3x5'))).toEqual([
      ' : Pt wyciskanie | 3x8; Dzień 1 przysiad | 3x5',
    ]);
  });

  it('a day without exercises is left out', () => {
    expect(told(parsePlan('Pn – góra\n\nWt – wolne\n\nŚr – nogi\nrdl 3x8'))).toEqual([
      '3 Nogi: rdl | 3x8',
    ]);
  });

  it('reads lines of Windows as well', () => {
    expect(told(parsePlan('Pn – góra\r\nrdl 3x8\r\n'))).toEqual(['1 Góra: rdl | 3x8']);
  });
});

it('reads a plan copied from a chat', () => {
  const text = `Hej, to Twój plan:
Poniedziałek i czwartek - pośladki
1. Hip thrust 4x8-10 (80 kg)
2. Bułgary 3x10 po 12 kg
3. Odwodzenie 3 serie po 15

Wtorek: plecy
- Ściąganie drążka 12,10,8
- Wiosło 60kg 4x8`;
  expect(told(parsePlan(text)).slice(-2)).toEqual([
    '14 Pośladki: Hip thrust | 4x8-10 | 80kg; Bułgary | 3x10 | 12kg; Odwodzenie | 3x15',
    '2 Plecy: Ściąganie drążka | 3x8-12; Wiosło | 4x8 | 60kg',
  ]);
});

it('never fails on whatever is pasted', () => {
  let seed = 7;
  const next = (limit: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % limit;
  const bits = [
    'pn',
    ' ',
    '3',
    'x',
    '10',
    '-',
    ',',
    '\n',
    'kg',
    ':',
    'ż',
    '×',
    '(',
    '\t',
    '1.',
    '😀',
  ];
  for (let round = 0; round < 500; round += 1) {
    const text = Array.from({ length: 40 }, () => bits[next(bits.length)]).join('');
    const days = parsePlan(text);
    expect(days.every(({ exercises }) => exercises.length > 0)).toBe(true);
    const amounts = days.flatMap(({ exercises }) =>
      exercises.flatMap(({ amount }) => amount ?? []),
    );
    expect(amounts.every(({ sets }) => sets > 0)).toBe(true);
    expect(amounts.every(({ reps }) => !reps || reps[0] <= reps[1])).toBe(true);
  }
});
