import { layout, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Chip,
  FormBar,
  FormField,
  FormPart,
  makeStyles,
  SecondaryButton,
  Stepper,
  Text,
  TextButton,
  useHaptics,
  useLargeText,
} from '@/ui';

import { CATEGORIES, isComplete, type Recipe, type RecipeForm } from '../domain/recipe';
import { ingredientText, parseIngredients, parseRecipe, parseSteps } from '../domain/recipeText';
import { useRecipeRepository, useRecipes } from './RecipeContext';

const LONGEST_TITLE = 100;
const LONGEST_TEXT = 8000;
const MINUTES_STEP = 5;
const MOST_MINUTES = 600;
const MOST_SERVINGS = 20;

/** Everything as it is typed; read only when it is saved. */
interface Draft extends Omit<RecipeForm, 'ingredients' | 'steps'> {
  readonly ingredients: string;
  readonly steps: string;
}

const EMPTY: Draft = {
  title: '',
  category: 'lunch',
  minutes: 15,
  servings: 2,
  kcal: null,
  protein: null,
  carbs: null,
  fat: null,
  ingredients: '',
  steps: '',
};

const draftOf = (recipe: Recipe): Draft => ({
  ...recipe,
  ingredients: recipe.ingredients.map(ingredientText).join('\n'),
  steps: recipe.steps.join('\n'),
});

const within = (value: number, least: number, most: number): number =>
  Math.min(most, Math.max(least, value));

const formOf = (draft: Draft): RecipeForm => ({
  ...draft,
  ingredients: parseIngredients(draft.ingredients),
  steps: parseSteps(draft.steps),
});

interface PartProps {
  readonly draft: Draft;
  readonly onChange: (change: Partial<Draft>) => void;
}

function Paste({ onChange }: Pick<PartProps, 'onChange'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [text, setText] = useState<string | null>(null);
  const arrange = () => {
    const { title, minutes, servings, ingredients, steps } = parseRecipe(text ?? '');
    onChange({
      title,
      ingredients,
      steps,
      ...(minutes ? { minutes: within(minutes, 0, MOST_MINUTES) } : {}),
      ...(servings ? { servings: within(servings, 1, MOST_SERVINGS) } : {}),
    });
    setText(null);
  };
  if (text === null) {
    return (
      <View style={styles.paste}>
        <SecondaryButton label={t('recipes.paste')} onPress={() => setText('')} />
      </View>
    );
  }
  return (
    <FormPart title={t('recipes.pasteHere')}>
      <FormField
        label={t('recipes.pasteHere')}
        value={text}
        isLong
        maxLength={LONGEST_TEXT}
        onChange={setText}
      />
      <TextButton label={t('recipes.arrange')} onPress={arrange} />
    </FormPart>
  );
}

function Numbers({ draft: { minutes, servings }, onChange }: PartProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const isLarge = useLargeText();
  const labels = { less: t('plan.less'), more: t('plan.more') };
  return (
    <View style={[styles.numbers, isLarge && styles.stacked]}>
      <Stepper
        label={t('recipes.time')}
        value={t('recipes.minutes', { count: minutes })}
        labels={labels}
        {...(isLarge ? {} : { style: styles.number })}
        onChange={(by) =>
          onChange({ minutes: within(minutes + by * MINUTES_STEP, 0, MOST_MINUTES) })
        }
      />
      <Stepper
        label={t('recipes.portions')}
        value={String(servings)}
        labels={labels}
        {...(isLarge ? {} : { style: styles.number })}
        onChange={(by) => onChange({ servings: within(servings + by, 1, MOST_SERVINGS) })}
      />
    </View>
  );
}

const MACROS = ['kcal', 'protein', 'carbs', 'fat'] as const;
const DIGITS = /\D/g;
const LONGEST_NUMBER = 4;

function Macros({ draft, onChange }: PartProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <FormPart title={t('recipes.macros')}>
      <View style={styles.macros}>
        {MACROS.map((key) => {
          const label = t(`recipes.macro.${key}`);
          return (
            <View key={key} style={styles.macro}>
              <FormField
                label={label}
                placeholder={label}
                value={draft[key] === null ? '' : String(draft[key])}
                isNumber
                maxLength={LONGEST_NUMBER}
                onChange={(text) => {
                  const digits = text.replace(DIGITS, '');
                  onChange({ [key]: digits === '' ? null : Number(digits) });
                }}
              />
            </View>
          );
        })}
      </View>
    </FormPart>
  );
}

function Fields({ draft, onChange }: PartProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <>
      <FormPart title={t('recipes.name')}>
        <FormField
          label={t('recipes.name')}
          value={draft.title}
          maxLength={LONGEST_TITLE}
          onChange={(title) => onChange({ title })}
        />
        <View style={styles.chips}>
          {CATEGORIES.map((category) => (
            <Chip
              key={category}
              label={t(`recipes.category.${category}`)}
              isSelected={category === draft.category}
              onPress={() => onChange({ category })}
            />
          ))}
        </View>
      </FormPart>
      <Numbers draft={draft} onChange={onChange} />
      <FormPart title={t('recipes.ingredients')}>
        <FormField
          label={t('recipes.ingredients')}
          placeholder={t('recipes.ingredientsHint')}
          value={draft.ingredients}
          isLong
          maxLength={LONGEST_TEXT}
          onChange={(ingredients) => onChange({ ingredients })}
        />
      </FormPart>
      <FormPart title={t('recipes.steps')}>
        <FormField
          label={t('recipes.steps')}
          placeholder={t('recipes.stepsHint')}
          value={draft.steps}
          isLong
          maxLength={LONGEST_TEXT}
          onChange={(steps) => onChange({ steps })}
        />
      </FormPart>
      <Text variant="footnote" color="textTertiary" style={styles.hint}>
        {t('recipes.linesHint')}
      </Text>
      <Macros draft={draft} onChange={onChange} />
    </>
  );
}

/** PrzepisDodaj, and the same for correcting. */
export function RecipeFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const { top, bottom } = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const repository = useRecipeRepository();
  const known = useRecipes().find((one) => one.id === id);
  const [draft, setDraft] = useState<Draft>(known ? draftOf(known) : EMPTY);
  const change = (next: Partial<Draft>) => setDraft((now) => ({ ...now, ...next }));
  const save = () => {
    repository.save(known?.id ?? null, formOf(draft));
    haptics.setSaved();
    router.back();
  };
  const remove = () => {
    if (!known) return;
    repository.remove(known.id);
    router.dismissTo('/recipes');
  };
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <FormBar
        title={t(known ? 'recipes.edit' : 'recipes.new')}
        cancel={t('workout.cancel')}
        save={t('plan.save')}
        canSave={isComplete(formOf(draft))}
        onCancel={() => router.back()}
        onSave={save}
      />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x34 }]}
      >
        {known ? null : <Paste onChange={change} />}
        <Fields draft={draft} onChange={change} />
        {known ? <TextButton label={t('recipes.remove')} isDestructive onPress={remove} /> : null}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin },
  paste: { marginTop: spacing.x16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x8 },
  numbers: { flexDirection: 'row', gap: spacing.x10, marginTop: spacing.x16 },
  stacked: { flexDirection: 'column' },
  number: { flex: 1 },
  hint: { marginTop: spacing.x8, marginHorizontal: layout.titleInset },
  macros: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x8 },
  macro: { flexGrow: 1, flexBasis: '46%' },
}));
