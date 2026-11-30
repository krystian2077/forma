import type { Recipe, RecipeForm } from '../domain/recipe';

export interface RecipeRepository {
  all(): readonly Recipe[];
  save(id: string | null, form: RecipeForm): void;
  remove(id: string): void;
  subscribe(listener: () => void): () => void;
}
