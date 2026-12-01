import {
  found,
  ingredientsOf,
  isComplete,
  recommended,
  scaled,
  timerOf,
  type Recipe,
} from './recipe';

const recipe = (changes: Partial<Recipe> = {}): Recipe => ({
  id: 'r',
  title: 'Kurczak z ryżem',
  category: 'lunch',
  minutes: 25,
  servings: 2,
  kcal: null,
  protein: null,
  carbs: null,
  fat: null,
  ingredients: [
    { name: 'Pierś z kurczaka', qty: 400_000, unit: 'g' },
    { name: 'Ryż basmati', qty: 150_000, unit: 'g' },
    { name: 'Sos sojowy', qty: 2000, unit: 'łyżki' },
  ],
  steps: [],
  ...changes,
});

describe('another number of servings', () => {
  it.each([
    [400_000, 'g', 2, 3, 600_000],
    [150_000, 'g', 2, 3, 225_000],
    [100_000, 'g', 3, 1, 35_000],
    [12_000, 'ml', 2, 1, 6000],
    [1000, 'g', 4, 1, 1000],
    [1000, 'sztuka', 2, 3, 1500],
    [1000, 'sztuka', 4, 1, 250],
    [500, 'łyżeczki', 4, 1, 125],
    [1000, 'łyżka', 1, 4, 4000],
    [2000, 'łyżki', 4, 3, 1500],
    [2000, 'łyżki', 2, 3, 3000],
    [1000, '', 3, 2, 625],
    [500, 'kg', 2, 3, 750],
    [333, 'g', 2, 2, 333],
    [0, '', 2, 4, 0],
  ] as const)('%s of "%s" for %s is for %s %s', (...row) => {
    const [qty, unit, from, to, expected] = row;
    expect(scaled({ name: 'x', qty, unit }, from, to)).toBe(expected);
  });
});

it('what is little never grows by more than a quarter', () => {
  for (const qty of [250, 500, 1000, 1500, 2000])
    for (let to = 1; to <= 8; to += 1) {
      const exact = (qty * to) / 4;
      if (exact >= 125) {
        const got = scaled({ name: 'sól', qty, unit: 'łyżeczki' }, 4, to);
        expect(got / exact).toBeLessThanOrEqual(1.25);
      }
    }
});

it.each([
  ['Kurczaka pokrój w kostkę i podsmaż', ['Pierś z kurczaka']],
  ['Ryż ugotuj. Dolej sosu.', ['Ryż basmati', 'Sos sojowy']],
  ['Podawaj od razu', []],
])('"%s" needs %j', (step, names) => {
  expect(ingredientsOf(step, recipe().ingredients).map(({ name }) => name)).toEqual(names);
});

it.each([
  ['Duś 5 minut.', 300],
  ['Podsmaż 6–7 minut', 420],
  ['Gotuj 5-6 min', 360],
  ['Piecz pół godziny', 1800],
  ['Piecz godzinę', 3600],
  ['Piecz 2 godziny', 7200],
  ['Piecz 1 h', 3600],
  ['Miksuj 30 sekund', 30],
  ['Miksuj 45 s', 45],
  ['Dodaj 2 szklanki wody', null],
  ['Nagrzej do 180 stopni', null],
  ['Wymieszaj', null],
  ['0 minut', null],
  ['Gotuj 1,5 godziny', 5400],
  ['Piecz 1.5 h', 5400],
  ['Piecz 1 godz. 30 min', 5400],
  ['Piecz 1 h i 15 min', 4500],
  ['Piecz 2 godziny. Studź 30 min', 7200],
  ['Czekaj 99999999999999 minut', 86_400],
])('"%s" takes %s seconds', (step, seconds) => {
  expect(timerOf(step)).toBe(seconds);
});

it('another end of a word is still the same word', () => {
  const carrot = { name: 'Marchewka', qty: 1000, unit: '' };
  expect(ingredientsOf('Marchewkę zetrzyj', [carrot])).toEqual([carrot]);
});

it('after a workout the one with the most protein is recommended', () => {
  const all = [
    recipe({ id: 'lunch', protein: 90 }),
    recipe({ id: 'unknown', category: 'afterWorkout' }),
    recipe({ id: 'best', category: 'afterWorkout', protein: 42 }),
    recipe({ id: 'other', category: 'afterWorkout', protein: 20 }),
  ];
  expect(recommended(all)?.id).toBe('best');
  expect(recommended([recipe()])).toBeNull();
});

it.each([
  ['', null, ['r', 's']],
  [' RYŻ ', null, ['r']],
  ['ryz', null, ['r']],
  ['łosoś', null, ['s']],
  ['losos', null, ['s']],
  ['sojowy', null, ['r']],
  ['', 'snack', ['s']],
  ['kurczak', 'snack', []],
] as const)('looking for "%s" in %s', (query, category, ids) => {
  const salmon = recipe({ id: 's', title: 'Łosoś', category: 'snack', ingredients: [] });
  expect(found([recipe(), salmon], query, category).map(({ id }) => id)).toEqual(ids);
});

it('needs only a name', () => {
  expect(isComplete(recipe({ ingredients: [] }))).toBe(true);
  expect(isComplete(recipe({ title: ' ' }))).toBe(false);
});
