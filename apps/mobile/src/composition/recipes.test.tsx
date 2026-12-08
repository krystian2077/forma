import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as KeepAwakeModule from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type * as React from 'react';

import { MeScreen } from '@/features/profile';
import { CookingScreen, RecipeScreen, RecipesScreen } from '@/features/recipes';
import { setUp, START } from '@/features/workout/testing/setUpWorkout';

import { container, show, tap } from './testing/showWorkout';

jest.mock('@/platform/network/useIsOffline', () => ({ useIsOffline: () => false }));
jest.mock('@/ui/CheckCircle', () => ({ CheckCircle: () => null }));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
  useLocalSearchParams: jest.fn(),
  useRouter: jest.fn(),
}));

const router = { back: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
let now = START;

beforeEach(() => {
  jest.clearAllMocks();
  now = START;
  jest.mocked(useRouter).mockReturnValue(router as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  jest.spyOn(container.clock, 'now').mockImplementation(() => new Date(now));
});
afterEach(() => {
  jest.useRealTimers();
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

describe('the list', () => {
  it('with nothing yet, it says what it is for', async () => {
    await show(setUp(), <RecipesScreen />);
    await tap('Dodaj przepis');
    expect(router.push).toHaveBeenCalledWith('/recipes/edit');
  });

  it('is searched by a name, an ingredient and a category', async () => {
    const shown = await show(setUp(), <RecipesScreen />);
    await add(shown);
    await add(shown, { title: 'Owsianka', ingredients: [], minutes: 0 });
    await act(async () => shown.plan.store.plan());
    const tile = (name: RegExp) => screen.queryAllByRole('button', { name }).length;
    expect(screen.getByText('2 przepisy')).toBeTruthy();
    await type('Nazwa albo składnik', 'brok');
    expect([tile(/^Kurczak/), tile(/^Owsianka/)]).toEqual([1, 0]);
    expect(screen.getByText('1 przepis')).toBeTruthy();
    await type('Nazwa albo składnik', 'nic takiego');
    expect(screen.getByText('Nic takiego nie ma')).toBeTruthy();
    await type('Nazwa albo składnik', '');
    await tap('Śniadanie');
    expect(tile(/^Kurczak/)).toBe(0);
    await tap('Wszystkie');
    await tap('Owsianka, Po treningu');
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/recipes/[id]',
      params: { id: 'recipe-2' },
    });
  });

  it('recommends something only on a day of the plan', async () => {
    const world = setUp();
    const shown = await show(world, <RecipesScreen />);
    await add(shown);
    const weekdays = shown.plan.store.plan()?.days[0]?.weekdays ?? [];
    const best = () => screen.queryByText('Po dzisiejszym treningu') !== null;
    const isToday = (weekdays as readonly number[]).includes(new Date(START).getDay() || 7);
    expect(best()).toBe(isToday);
    await act(async () => world.local.remove('plan_days', 'day'));
    expect(best()).toBe(false);
  });

  it('is in Me only as long as the module is on', async () => {
    const shown = await show(setUp(), <MeScreen />);
    expect(screen.queryByText('Moje przepisy')).toBeNull();
    await act(async () => shown.modules.setOn('recipes', true));
    await tap('Moje przepisy');
    expect(router.push).toHaveBeenLastCalledWith('/recipes');
  });
});

describe('one recipe', () => {
  const line = (name: string | RegExp) => screen.getByRole('checkbox', { name });

  it('is counted for another number of servings', async () => {
    await show(await withRecipe(), <RecipeScreen />);
    expect(line(/^Pierś z kurczaka, 400.g$/)).toBeTruthy();
    await tap('Porcje: więcej');
    expect(line(/^Pierś z kurczaka, 600.g$/)).toBeTruthy();
    expect(line(/^Brokuł, 1½.sztuki$/)).toBeTruthy();
    expect(line('Sól')).toBeTruthy();
    await tap('Porcje: mniej');
    await tap('Porcje: mniej');
    await tap('Porcje: mniej');
    expect(line(/^Pierś z kurczaka, 200.g$/)).toBeTruthy();
    await tap('Tryb gotowania');
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/recipes/cook',
      params: { id: 'recipe-1', servings: '1' },
    });
  });

  it('follows a correction of the servings until somebody chose a number', async () => {
    const shown = await show(await withRecipe(), <RecipeScreen />);
    await act(async () => shown.recipes.save('recipe-1', { ...FORM, servings: 4 }));
    expect(line(/^Pierś z kurczaka, 400.g$/)).toBeTruthy();
    await tap('Porcje: mniej');
    expect(line(/^Pierś z kurczaka, 300.g$/)).toBeTruthy();
  });

  it('ingredients are ticked off one by one', async () => {
    await show(await withRecipe(), <RecipeScreen />);
    await fireEvent.press(line('Sól'));
    expect(line('Sól')).toBeChecked();
    expect(line(/^Brokuł/)).not.toBeChecked();
  });

  it('shows only the numbers that somebody counted', async () => {
    await show(await withRecipe(), <RecipeScreen />);
    expect(screen.getByText('Białko')).toBeTruthy();
    expect(screen.queryByText('Tłuszcz')).toBeNull();
  });

  it('without steps there is nothing to cook', async () => {
    await show(await withRecipe({ steps: [], ingredients: [] }), <RecipeScreen />);
    expect(screen.queryByText('Tryb gotowania')).toBeNull();
    expect(screen.queryByText('Składniki')).toBeNull();
  });

  it('goes back when it is removed', async () => {
    const shown = await show(await withRecipe(), <RecipeScreen />);
    await act(async () => shown.recipes.remove('recipe-1'));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('cooking', () => {
  it('goes step by step, with what each of them needs', async () => {
    const world = await withRecipe();
    params({ id: 'recipe-1', servings: '4' });
    await show(world, <CookingScreen />);
    expect(screen.getByText('Krok 1 z 2')).toBeTruthy();
    expect(screen.getByText(/^Pierś z kurczaka · 800.g$/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Wstecz' })).toBeDisabled();
    await tap('Dalej');
    expect(screen.getByText('Podawaj.')).toBeTruthy();
    expect(screen.queryByText('Do tego kroku')).toBeNull();
    expect(screen.queryByText('Włącz minutnik')).toBeNull();
    await tap('Wstecz');
    expect(screen.getByText('Krok 1 z 2')).toBeTruthy();
    await tap('Dalej');
    await tap('Gotowe');
    expect(router.back).toHaveBeenCalled();
  });

  it('the timer tells the truth also after the phone slept, and rings once', async () => {
    jest.useFakeTimers({ doNotFake: ['performance'] });
    const ring = jest.spyOn(container.haptics, 'timerEnd');
    await show(await withRecipe(), <CookingScreen />);
    const pass = (ms: number) =>
      act(async () => {
        now += ms;
        jest.advanceTimersByTime(300);
      });
    const reads = (time: string) => screen.getByLabelText(`Minutnik: ${time}`);
    expect(reads('7:00')).toBeTruthy();
    await pass(60_000);
    expect(reads('7:00')).toBeTruthy();
    await tap('Włącz minutnik');
    await pass(65_000);
    expect(reads('5:55')).toBeTruthy();
    await tap('Zatrzymaj');
    await pass(60_000);
    expect(reads('5:55')).toBeTruthy();
    await tap('Włącz minutnik');
    await pass(5000);
    expect(reads('5:50')).toBeTruthy();
    await pass(3_600_000);
    await pass(1000);
    expect(reads('0:00')).toBeTruthy();
    expect(ring).toHaveBeenCalledTimes(1);
    // Another step changes nothing: rice cooks on.
    await tap('Jeszcze raz');
    await tap('Dalej');
    expect(screen.queryByLabelText(/^Minutnik/)).toBeNull();
    await pass(60_000);
    await tap('Wstecz');
    expect(reads('6:00')).toBeTruthy();
  });

  it('the screen stays on only while cooking', async () => {
    const KeepAwake = jest.requireMock<typeof KeepAwakeModule>('expo-keep-awake');
    const on = jest.spyOn(KeepAwake, 'activateKeepAwakeAsync').mockResolvedValue();
    const off = jest.spyOn(KeepAwake, 'deactivateKeepAwake').mockResolvedValue();
    const shown = await show(await withRecipe(), <CookingScreen />);
    expect(on).toHaveBeenCalledWith('cooking');
    expect(off).not.toHaveBeenCalled();
    await shown.unmount();
    await act(async () => undefined);
    expect(off).toHaveBeenCalledWith('cooking');
  });
});
