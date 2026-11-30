import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCards, useLayouts } from '@/features/cards';
import { useExercise } from '@/features/library';
import { pluralForm } from '@/platform/format/plural';
import {
  CheckCircle,
  ExerciseThumb,
  FormBar,
  makeStyles,
  SearchField,
  Segmented,
  SettingsSectionLabel,
  Text,
  Touchable,
} from '@/ui';

import {
  MOST_PINNED,
  parsePinned,
  PINNED_MEASURES,
  togglePinned,
  type PinnedMeasure,
} from '../domain/pinned';
import { useHistory, useHistoryVersion } from './HistoryContext';
import { kilograms } from './useHistoryTexts';

interface Candidate {
  readonly id: string;
  readonly name: string;
  readonly workouts: number;
  readonly grams: number;
}

/** What was done at least twice: a line needs two points. The most frequent first. */
function useCandidates(text: string): readonly Candidate[] {
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  const all = useMemo(() => {
    const ids = version >= 0 ? [...repository.knownFingerprints().keys()] : [];
    return ids
      .map((id) => {
        const { points } = records.of(id);
        const grams = points.at(-1)?.grams ?? 0;
        return { id, name: repository.nameOf(id), workouts: points.length, grams };
      })
      .filter(({ workouts }) => workouts > 1)
      .sort((a, b) => b.workouts - a.workouts || a.name.localeCompare(b.name, 'pl'));
  }, [repository, records, version]);
  const typed = text.trim().toLocaleLowerCase();
  return all.filter(({ name }) => name.toLocaleLowerCase().includes(typed));
}

interface RowProps {
  readonly candidate: Candidate;
  readonly isPinned: boolean;
  readonly isBlocked: boolean;
  readonly onPress: () => void;
}

function Row({ candidate, isPinned, isBlocked, onPress }: RowProps) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const { id, name, workouts, grams } = candidate;
  const exercise = useExercise(id);
  const count = t(`pin.times.${pluralForm(workouts, i18n.language)}`, { count: workouts });
  const last = grams > 0 ? t('pin.lastly', { weight: kilograms(grams) }) : '';
  const detail = [count, last].filter(Boolean).join(' · ');
  return (
    <Touchable
      accessibilityLabel={`${name}, ${detail}`}
      accessibilityState={{ selected: isPinned, disabled: isBlocked }}
      disabled={isBlocked}
      feedback="selection"
      scale="card"
      onPress={onPress}
      style={[styles.row, isBlocked && styles.blocked]}
    >
      <ExerciseThumb
        main={exercise?.primaryMuscles ?? []}
        helping={exercise?.secondaryMuscles ?? []}
      />
      <View style={styles.texts}>
        <Text variant="bodyRowStrong">{name}</Text>
        <Text variant="footnote" color="textSecondary">
          {detail}
        </Text>
      </View>
      <CheckCircle isChecked={isPinned} />
    </Touchable>
  );
}

/** PrzypnijCwiczenia: which exercises the card of the history follows. */
export function PinnedScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  const layouts = useLayouts();
  const { repository } = useHistory();
  const config = useCards('history').find(({ placed }) => placed.type === 'pinned')?.placed.config;
  const [text, setText] = useState('');
  const [pinned, setPinned] = useState(() => {
    const saved = parsePinned(config ?? {});
    const favorite = repository.favoriteExercise();
    const ids = saved.exerciseIds.length > 0 || !favorite ? saved.exerciseIds : [favorite];
    return { ...saved, exerciseIds: ids };
  });
  const candidates = useCandidates(text);
  const { exerciseIds, measure } = pinned;
  const save = () => {
    layouts.configure('history', 'pinned', { ...pinned });
    router.back();
  };
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <FormBar
        title={t('cards.name.pinned')}
        cancel={t('workout.cancel')}
        save={t('done')}
        canSave={exerciseIds.length > 0}
        onCancel={() => router.back()}
        onSave={save}
      />
      <FlatList
        data={candidates}
        extraData={exerciseIds}
        keyExtractor={({ id }) => id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x34 }]}
        ListHeaderComponent={
          <View style={styles.head}>
            <SearchField
              placeholder={t('pin.searchExercise')}
              clearLabel={t('library.clear')}
              value={text}
              onChange={setText}
            />
            <Text variant="detail" color="textSecondary">
              {t('pin.pinLead', { most: MOST_PINNED })}
            </Text>
            <Segmented<PinnedMeasure>
              accessibilityLabel={t('pin.chartShows')}
              value={measure}
              onChange={(next) => setPinned({ ...pinned, measure: next })}
              options={PINNED_MEASURES.map((value) => ({
                value,
                label: t(`pin.measure.${value}`),
              }))}
            />
            <SettingsSectionLabel
              title={t('pin.picked', { count: exerciseIds.length, most: MOST_PINNED })}
            />
          </View>
        }
        renderItem={({ item }) => (
          <Row
            candidate={item}
            isPinned={exerciseIds.includes(item.id)}
            isBlocked={exerciseIds.length >= MOST_PINNED && !exerciseIds.includes(item.id)}
            onPress={() =>
              setPinned({ ...pinned, exerciseIds: togglePinned(exerciseIds, item.id) })
            }
          />
        )}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: spacing.x8 },
  head: { gap: spacing.x12, marginBottom: spacing.x8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    paddingVertical: spacing.x10,
    paddingHorizontal: spacing.x4,
  },
  blocked: { opacity: 0.5 },
  texts: { flex: 1, minWidth: 0, gap: spacing.x2 },
}));
