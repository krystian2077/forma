import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import type { RecipeRepository } from '../application/ports';
import type { Recipe } from '../domain/recipe';

const RecipeContext = createContext<RecipeRepository | null>(null);

interface RecipeProviderProps {
  readonly account: { readonly recipes: RecipeRepository } | null;
  readonly children: ReactNode;
}

export const RecipeProvider = ({ account, children }: RecipeProviderProps) => (
  <RecipeContext value={account?.recipes ?? null}>{children}</RecipeContext>
);

export function useRecipeRepository(): RecipeRepository {
  const repository = useContext(RecipeContext);
  if (!repository) throw new Error('Recipes need somebody signed in');
  return repository;
}

export function useRecipes(): readonly Recipe[] {
  const repository = useRecipeRepository();
  return useSyncExternalStore(repository.subscribe, repository.all);
}

/** The recipe of this screen. When it is gone, so is the screen. */
export function useOpenRecipe(): Recipe | null {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const recipe = useRecipes().find((one) => one.id === id) ?? null;
  const isGone = recipe === null;
  useFocusEffect(
    useCallback(() => {
      if (isGone) router.back();
    }, [isGone, router]),
  );
  return recipe;
}
