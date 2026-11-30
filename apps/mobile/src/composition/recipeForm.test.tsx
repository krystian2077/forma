import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type * as React from 'react';

import { RecipeFormScreen, RecipesScreen } from '@/features/recipes';
import { setUp } from '@/features/workout/testing/setUpWorkout';

import { show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

const FORM = {
  title: 'Kurczak z ryżem',
  category: 'afterWorkout' as const,
  minutes: 25,
  servings: 2,
  kcal: 520,
  protein: 42,
  carbs: null,
  fat: null,
  ingredients: [
    { name: 'Pierś z kurczaka', qty: 400_000, unit: 'g' },
    { name: 'Brokuł', qty: 1000, unit: 'sztuka' },
    { name: 'Sól', qty: 0, unit: '' },
  ],
  steps: ['Kurczaka podsmaż 6–7 minut.', 'Podawaj.'],
};
const params = (value: Record<string, string>) =>
  jest.mocked(useLocalSearchParams).mockReturnValue(value);
type Shown = Awaited<ReturnType<typeof show>>;
const add = ({ recipes }: Shown, changes: Partial<typeof FORM> = {}) =>
  act(async () => recipes.save(null, { ...FORM, ...changes }));
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

/** A world in which the recipe is already there. */
async function withRecipe(changes: Partial<typeof FORM> = {}) {
  const world = setUp();
  const shown = await show(world, <RecipesScreen />);
  await add(shown, changes);
  await act(async () => shown.unmount());
  params({ id: 'recipe-1' });
  return world;
}

describe('the form', () => {
  const only = ({ recipes }: Shown) => recipes.all()[0];

  it('keeps what was typed, line by line', async () => {
    const shown = await show(setUp(), <RecipeFormScreen />);
    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
    await type('Nazwa', ' Placki ');
    await tap('Przekąska');
    await tap('Czas: więcej');
    await tap('Porcje: mniej');
    await type('Składniki', 'Banan 2 sztuki\n\n60 g płatków');
    await type('Przygotowanie', '1. Zmiksuj.\n2. Smaż 3 minuty.');
    await type('Białko', '1a8');
    await tap('Zapisz');
    expect(only(shown)).toEqual({
      id: 'recipe-1',
      title: 'Placki',
      category: 'snack',
      minutes: 20,
      servings: 1,
      kcal: null,
      protein: 18,
      carbs: null,
      fat: null,
      ingredients: [
        { name: 'Banan', qty: 2000, unit: 'sztuki' },
        { name: 'płatków', qty: 60_000, unit: 'g' },
      ],
      steps: ['Zmiksuj.', 'Smaż 3 minuty.'],
    });
    expect(router.back).toHaveBeenCalled();
  });

  it('arranges a pasted recipe, to be looked at before it is kept', async () => {
    const shown = await show(setUp(), <RecipeFormScreen />);
    await tap('Wklej przepis z tekstu');
    await type(
      'Wklej cały przepis',
      'Zupa\n40 min, 4 porcje\nSkładniki\nMarchew 3\nWykonanie\nGotuj.',
    );
    await tap('Ułóż');
    expect(shown.recipes.all()).toEqual([]);
    expect(screen.getByLabelText('Nazwa').props['value']).toBe('Zupa');
    await tap('Zapisz');
    expect(only(shown)).toMatchObject({
      title: 'Zupa',
      minutes: 40,
      servings: 4,
      ingredients: [{ name: 'Marchew', qty: 3000, unit: '' }],
      steps: ['Gotuj.'],
    });
  });

  it('corrects and removes', async () => {
    const shown = await show(await withRecipe(), <RecipeFormScreen />);
    expect(screen.queryByText('Wklej przepis z tekstu')).toBeNull();
    expect(screen.getByLabelText('Składniki').props['value']).toBe(
      'Pierś z kurczaka 400 g\nBrokuł 1 sztuka\nSól',
    );
    await type('Nazwa', 'Kurczak');
    await type('Kalorie', '');
    await tap('Zapisz');
    expect(shown.recipes.all()).toEqual([
      { ...FORM, id: 'recipe-1', title: 'Kurczak', kcal: null },
    ]);
    await tap('Usuń przepis');
    expect(shown.recipes.all()).toEqual([]);
    expect(router.dismissTo).toHaveBeenCalledWith('/recipes');
  });

  it('corrects the one it was opened for', async () => {
    const world = setUp();
    const first = await show(world, <RecipesScreen />);
    await add(first);
    await add(first, { title: 'Zupa' });
    await act(async () => first.unmount());
    params({ id: 'recipe-2' });
    const shown = await show(world, <RecipeFormScreen />);
    await type('Nazwa', 'Rosół');
    await tap('Zapisz');
    expect(shown.recipes.all().map(({ id, title }) => [id, title])).toEqual([
      ['recipe-1', 'Kurczak z ryżem'],
      ['recipe-2', 'Rosół'],
    ]);
  });
});
