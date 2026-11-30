import { asc, eq, isNull } from 'drizzle-orm';

import type { IdGenerator } from '@/core/application/IdGenerator';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { recipes } from '@/platform/db/schema/wellbeing';

import type { RecipeRepository } from '../application/ports';
import { CATEGORIES, timerOf, type Recipe, type RecipeForm } from '../domain/recipe';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
  readonly now: () => number;
}

type Row = typeof recipes.$inferSelect;

const toRecipe = (row: Row): Recipe => ({
  id: row.id,
  title: row.title,
  // A category of a newer version is better shown somewhere than nowhere.
  category: CATEGORIES.find((one) => one === row.category) ?? 'lunch',
  minutes: row.minutes,
  servings: row.servings,
  kcal: row.kcal,
  protein: row.protein_g,
  carbs: row.carbs_g,
  fat: row.fat_g,
  ingredients: row.ingredients,
  steps: row.steps.map(({ text }) => text),
});

const toPayload = (form: RecipeForm) => ({
  title: form.title.trim(),
  category: form.category,
  minutes: form.minutes,
  servings: form.servings,
  kcal: form.kcal,
  protein_g: form.protein,
  carbs_g: form.carbs,
  fat_g: form.fat,
  ingredients: [...form.ingredients],
  steps: form.steps.map((text) => ({ text, timer_s: timerOf(text) })),
});

export function createSqliteRecipes({ local, ids, now }: Dependencies): RecipeRepository {
  const listeners = new Set<() => void>();
  // The same list as long as nothing changed, so that React may compare it.
  let cached: readonly Recipe[] | null = null;
  local.subscribe((tables) => {
    if (!tables.has('recipes')) return;
    cached = null;
    listeners.forEach((listener) => listener());
  });
  return {
    all() {
      cached ??= local.db
        .select()
        .from(recipes)
        .where(isNull(recipes.deleted_at))
        .orderBy(asc(recipes.title), asc(recipes.id))
        .all()
        .map(toRecipe);
      return cached;
    },
    save(id, form) {
      const row = id ? local.db.select().from(recipes).where(eq(recipes.id, id)).get() : undefined;
      local.save('recipes', row?.id ?? ids.next(), {
        ...toPayload(form),
        created_at: row?.created_at ?? now(),
        tags: row?.tags ?? [],
      });
    },
    remove: (id) => local.remove('recipes', id),
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
