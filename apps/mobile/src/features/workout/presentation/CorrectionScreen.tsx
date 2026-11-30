import { layout, radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Card,
  FormBar,
  makeStyles,
  Note,
  PrimaryButton,
  ReorderList,
  Text,
  TextButton,
  Touchable,
  useHaptics,
} from '@/ui';

import type { CorrectedExercise, Correction } from '../domain/correction';
import { CorrectionExercise } from './CorrectionExercise';
import { useCorrection, useCorrectionStore } from './CorrectionContext';
import { When } from './CorrectionParts';
import { NumberKeys } from './NumberKeys';
import { useReveal, type Report } from './useReveal';

function Order({ exercises }: { readonly exercises: readonly CorrectedExercise[] }) {
  const { t } = useTranslation();
  const store = useCorrectionStore();
  return (
    <ReorderList
      items={exercises.map(({ key, name }) => ({ id: key, title: name, control: null }))}
      labels={{ handle: t('reorder.handle'), up: t('reorder.up'), down: t('reorder.down') }}
      onMove={store.move}
    />
  );
}

interface ContentProps {
  readonly correction: Correction;
}

interface ExercisesProps extends ContentProps {
  readonly report: Report;
}

function Exercises({ correction, report }: ExercisesProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const [isOrdering, setIsOrdering] = useState(false);
  const { exercises, active } = correction;
  if (isOrdering) {
    return (
      <View style={styles.order}>
        <Order exercises={exercises} />
        <PrimaryButton label={t('correction.ordered')} onPress={() => setIsOrdering(false)} />
      </View>
    );
  }
  return (
    <>
      {exercises.map((exercise) => (
        <CorrectionExercise
          key={exercise.key}
          exercise={exercise}
          report={report}
          activeSet={active?.exercise === exercise.key ? active.set : null}
          onOrder={exercises.length > 1 ? () => setIsOrdering(true) : null}
        />
      ))}
      <Touchable
        accessibilityLabel={t('correction.addExercise')}
        hitSlop={12}
        onPress={() => router.push('/history/add-exercise')}
        style={styles.add}
      >
        <Text variant="subheadStrong" color="accent">
          {`+ ${t('correction.exercise')}`}
        </Text>
      </Touchable>
    </>
  );
}

function Keys() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useCorrectionStore();
  const { bottom } = useSafeAreaInsets();
  return (
    <Card style={[styles.keys, { paddingBottom: Math.max(bottom, spacing.x20) }]}>
      <PrimaryButton label={t('correction.typed')} isQuiet onPress={store.stopTyping} />
      <NumberKeys onKey={(key) => store.press(key)} onErase={store.erase} onClear={store.clear} />
    </Card>
  );
}

function Content({ correction }: ContentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useCorrectionStore();
  const haptics = useHaptics();
  const { top, bottom } = useSafeAreaInsets();
  const { active, startedAt, seconds } = correction;
  const { scroll, report, onLayout, onScroll } = useReveal(active?.set ?? null);
  const leave = () => {
    store.cancel();
    router.back();
  };
  const save = () => {
    if (!store.save()) return;
    haptics.setSaved();
    router.back();
  };
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <FormBar
        title={t('correction.title')}
        cancel={t('workout.cancel')}
        save={t('done')}
        onCancel={leave}
        onSave={save}
        canSave={store.canSave()}
      />
      <ScrollView
        ref={scroll}
        onLayout={onLayout}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x20 }]}
      >
        <When startedAt={startedAt} seconds={seconds} />
        <Exercises correction={correction} report={report} />
        <Note text={t('correction.note')} />
        <TextButton
          label={t('workout.discard')}
          isDestructive
          onPress={() => router.push('/history/remove')}
        />
      </ScrollView>
      {active ? <Keys /> : null}
    </View>
  );
}

/** C3 TreningPoprawka. Everything happens on a copy until "Gotowe". */
export function CorrectionScreen() {
  const router = useRouter();
  const styles = useStyles();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const store = useCorrectionStore();
  const correction = useCorrection();
  useEffect(() => {
    if (store.view()?.id !== id && !store.open(id)) router.back();
  }, [store, id, router]);
  // While the screen slides away there is nothing to correct any more; it must not go blank.
  const [last, setLast] = useState(correction);
  if (correction && correction !== last) setLast(correction);
  const shown = correction ?? last;
  return shown ? <Content correction={shown} /> : <View style={styles.screen} />;
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: spacing.x10, gap: spacing.x10 },
  add: { paddingHorizontal: spacing.x4, paddingVertical: spacing.x6, alignSelf: 'flex-start' },
  order: { gap: spacing.x12, marginTop: spacing.x8 },
  keys: {
    borderRadius: 0,
    borderTopLeftRadius: radius.keypadSheet,
    borderTopRightRadius: radius.keypadSheet,
    paddingHorizontal: spacing.x16,
    paddingTop: spacing.x10,
    gap: spacing.x10,
  },
}));
