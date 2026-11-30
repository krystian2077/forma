import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import {
  LibraryScreen,
  OwnExerciseScreen,
  type Exercise,
  type OwnExercise,
} from '@/features/library';
import { useDayEditor, useEditedDay, usePlan, usePlanStore } from '@/features/plan';
import { useHaptics } from '@/ui';

import { useAccountScope } from './AccountScopeContext';

type Params = { mode?: 'choose' | 'replace'; item?: string };

/** Choosing for the day that is being edited, adding to the plan, or only looking. */
function useMode() {
  const router = useRouter();
  const haptics = useHaptics();
  const { mode, item = '' } = useLocalSearchParams<Params>();
  const store = usePlanStore();
  const editor = useDayEditor();
  const choose = useCallback(
    (id: string) => {
      if (mode === 'replace') {
        if (editor.replace(item, id)) haptics.selection();
        router.back();
      } else if (mode === 'choose') {
        if (editor.add(id)) haptics.selection();
      } else router.push({ pathname: '/plan/add', params: { exercise: id } });
    },
    [mode, item, editor, haptics, router],
  );
  return { mode, store, editor, choose };
}

/** Joins the library with the plan: the library does not know about plans. */
export function LibraryRoute() {
  const { t } = useTranslation();
  const router = useRouter();
  const { mode, store, editor, choose } = useMode();
  const plan = usePlan();
  const day = useEditedDay();
  const badgeOf = useCallback(
    ({ id }: Exercise) => {
      if (mode === 'replace') return null;
      if (mode === 'choose') return editor.has(id) ? t('library.inDay') : null;
      return store.has(id) ? t('library.inPlan') : null;
    },
    [mode, store, editor, t],
  );
  const add = useCallback(({ id }: Exercise) => choose(id), [choose]);
  const open = useCallback(
    ({ id }: Exercise) =>
      mode === 'replace'
        ? choose(id)
        : router.push({
            pathname: '/exercise/[id]',
            params: { id, ...(mode ? {} : { add: '1' }) },
          }),
    [mode, choose, router],
  );
  const own = useCallback(
    (name: string) =>
      router.push({ pathname: '/library/own', params: { name, ...(mode ? { mode } : {}) } }),
    [mode, router],
  );
  return (
    <LibraryScreen
      badgeOf={badgeOf}
      version={mode === 'choose' ? day : plan}
      onOpen={open}
      onAdd={mode === 'replace' ? undefined : add}
      onOwn={own}
    />
  );
}

export function OwnExerciseRoute() {
  const router = useRouter();
  const haptics = useHaptics();
  const { scope } = useAccountScope();
  const { name = '', mode } = useLocalSearchParams<{ name?: string; mode?: string }>();
  const editor = useDayEditor();
  const save = (exercise: OwnExercise) => {
    const id = scope?.ownExercises.add(exercise);
    if (!id) return;
    haptics.setSaved();
    router.back();
    if (mode === 'choose') editor.add(id);
    else if (!mode) router.push({ pathname: '/plan/add', params: { exercise: id } });
  };
  const use = ({ id }: Exercise) => {
    router.back();
    if (mode === 'choose') editor.add(id);
    else if (!mode) router.push({ pathname: '/exercise/[id]', params: { id, add: '1' } });
  };
  return <OwnExerciseScreen name={name} onCancel={() => router.back()} onSave={save} onUse={use} />;
}
