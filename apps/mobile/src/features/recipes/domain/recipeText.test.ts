import {
  ingredientText,
  parseIngredient,
  parseIngredients,
  parseRecipe,
  parseSteps,
} from './recipeText';

describe('an ingredient', () => {
  it.each([
    ['Pierś z kurczaka 400 g', 'Pierś z kurczaka', 400_000, 'g'],
    ['400 g piersi z kurczaka', 'piersi z kurczaka', 400_000, 'g'],
    ['- 150g ryżu basmati', 'ryżu basmati', 150_000, 'g'],
    ['• Brokuł: 1 sztuka', 'Brokuł', 1000, 'sztuka'],
    ['Sos sojowy – 2 łyżki', 'Sos sojowy', 2000, 'łyżki'],
    ['2 łyżki sosu sojowego', 'sosu sojowego', 2000, 'łyżki'],
    ['1/2 szklanki mleka', 'mleka', 500, 'szklanki'],
    ['½ cytryny', 'cytryny', 500, ''],
    ['pół szklanki mleka', 'mleka', 500, 'szklanki'],
    ['1 1/2 szklanki mleka', 'mleka', 1500, 'szklanki'],
    ['2-3 ząbki czosnku', 'czosnku', 3000, 'ząbki'],
    ['łyżka masła', 'masła', 1000, 'łyżka'],
    ['2 x 150 g piersi', 'piersi', 300_000, 'g'],
    ['Mleko pół szklanki', 'Mleko pół szklanki', 0, ''],
    ['1½ szklanki wody', 'wody', 1500, 'szklanki'],
    ['Banan 2 sztuki', 'Banan', 2000, 'sztuki'],
    ['2 jajka', 'jajka', 2000, ''],
    ['1,5 kg ziemniaków', 'ziemniaków', 1_500_000 / 1000, 'kg'],
    ['3 ząbki czosnku', 'czosnku', 3000, 'ząbki'],
    ['1. 200 ml mleka', 'mleka', 200_000, 'ml'],
    ['Jajka, 3 szt.', 'Jajka', 3000, 'szt.'],
    ['Sól i pieprz', 'Sól i pieprz', 0, ''],
    ['Mleko 2% 200 ml', 'Mleko 2%', 200_000, 'ml'],
    ['1/0 szklanki wody', 'wody', 0, 'szklanki'],
    ['2 gruszki', 'gruszki', 2000, ''],
    ['4 listki bazylii', 'listki bazylii', 4000, ''],
  ] as const)('"%s"', (...[line, name, qty, unit]) => {
    expect(parseIngredient(line)).toEqual({ name, qty, unit });
  });

  it.each(['Pierś z kurczaka 400 g', 'Banan 2 sztuki', 'Jajka 3', 'Sól', 'Mleko 1,5 l'])(
    '"%s" is written the way it was read',
    (line) => {
      expect(ingredientText(parseIngredient(line))).toBe(line);
    },
  );

  it.each([`2 szt${'u'.repeat(40)} mąki`, `Mąka 2 szt${'u'.repeat(40)}`])(
    'a unit is never longer than the server takes: %s',
    (line) => {
      expect(parseIngredient(line).unit.length).toBeLessThanOrEqual(20);
      expect(parseIngredient(line).name).toContain('ąk');
    },
  );

  it('empty lines are nothing, and there is an end to everything', () => {
    expect(parseIngredients('Sól\n\n - \n Pieprz ')).toHaveLength(2);
    expect(parseIngredients('Sól\n'.repeat(200))).toHaveLength(100);
    expect(parseIngredient('a'.repeat(500)).name).toHaveLength(200);
    expect(parseIngredient('99999999999999 g soli').qty).toBe(1_000_000_000);
  });
});

it('steps lose their numbers', () => {
  expect(parseSteps('1. Ugotuj ryż.\n2) Usmaż.\n\n- Podaj 5 minut później.')).toEqual([
    'Ugotuj ryż.',
    'Usmaż.',
    'Podaj 5 minut później.',
  ]);
  expect(parseSteps('x'.repeat(5000))[0]).toHaveLength(4000);
});

describe('a pasted recipe', () => {
  it('with headers', () => {
    const text = `Kurczak z ryżem
25 min, 2 porcje

Składniki:
- Pierś z kurczaka 400 g
- Sól

Przygotowanie:
1. Ryż ugotuj 10 minut.
2. Kurczaka podsmaż`;
    expect(parseRecipe(text)).toEqual({
      title: 'Kurczak z ryżem',
      minutes: 25,
      servings: 2,
      ingredients: 'Pierś z kurczaka 400 g\nSól',
      steps: 'Ryż ugotuj 10 minut.\nKurczaka podsmaż',
    });
  });

  it('without headers', () => {
    const text = 'Owsianka\n60 g płatków\n1 banan\nZalej płatki wodą.\nGotuj 5 minut.';
    expect(parseRecipe(text)).toEqual({
      title: 'Owsianka',
      minutes: null,
      servings: null,
      ingredients: '60 g płatków\n1 banan',
      steps: 'Zalej płatki wodą.\nGotuj 5 minut.',
    });
  });

  it('a sentence is a step, also with a number in it', () => {
    const { ingredients, steps } = parseRecipe('Jajecznica\n3 jajka wbij do miski.\nSmaż.');
    expect([ingredients, steps]).toEqual(['', '3 jajka wbij do miski.\nSmaż.']);
  });

  it('servings may be in the header', () => {
    expect(parseRecipe('Zupa\nSkładniki (4 porcje)\nSól').servings).toBe(4);
    expect(parseRecipe('Zupa\nSkładniki dla 3 osób\nSól').servings).toBe(3);
  });

  it.each([
    ['4 osoby\n1 godz 30 min', 4, 90],
    ['2 godziny', null, 120],
    ['3 porcje', 3, null],
    ['45 min, 2 osób', 2, 45],
  ])('"%s" above the ingredients', (about, servings, minutes) => {
    const recipe = parseRecipe(`Zupa\n${about}\nSkładniki\nsól`);
    expect([recipe.servings, recipe.minutes, recipe.ingredients]).toEqual([
      servings,
      minutes,
      'sól',
    ]);
  });

  it('nothing is nothing', () => {
    expect(parseRecipe(' \n ')).toEqual({
      title: '',
      minutes: null,
      servings: null,
      ingredients: '',
      steps: '',
    });
  });
});
