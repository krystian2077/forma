import { spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  ListGroup,
  ListRow,
  makeStyles,
  SecondaryButton,
  Segmented,
  Sheet,
  Stepper,
  Text,
  TextButton,
  Toggle,
} from '@/ui';

import { changeReps, changeRest, changeSets, changeWidth, type PlanItem } from '../domain/planDay';
import { useDayEditor, useEditedDay, usePlanExercises } from './PlanContext';
import { usePlanTexts } from './usePlanTexts';

const DURATION_STEP = 5;
const DEFAULT_REST_S = 360;

interface ItemProps {
  readonly item: PlanItem;
}

function Amounts({ item }: ItemProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const editor = useDayEditor();
  const { duration } = usePlanTexts();
  const { id, sets, reps, durationS, restS } = item;
  const labels = { less: t('plan.less'), more: t('plan.more') };
  return (
    <>
      <View style={styles.row}>
        <Stepper
          label={t('plan.setsLabel')}
          value={String(sets)}
          labels={labels}
          onChange={(by) => editor.change(id, { sets: changeSets(sets, by) })}
          style={styles.half}
        />
        <Stepper
          label={t('plan.rest')}
          value={duration(restS ?? DEFAULT_REST_S)}
          labels={labels}
          onChange={(by) => editor.change(id, { restS: changeRest(restS, by) })}
          style={styles.half}
        />
      </View>
      {reps ? (
        <View style={styles.row}>
          <Stepper
            label={t('plan.repsFrom')}
            value={String(reps[0])}
            labels={labels}
            onChange={(by) => editor.change(id, { reps: changeReps(reps, by) })}
            style={styles.half}
          />
          <Stepper
            label={t('plan.repsTo')}
            value={String(reps[1])}
            labels={labels}
            onChange={(by) => editor.change(id, { reps: changeWidth(reps, by) })}
            style={styles.half}
          />
        </View>
      ) : null}
      {durationS === null ? null : (
        <Stepper
          label={t('plan.time')}
          value={duration(durationS)}
          labels={labels}
          onChange={(by) =>
            editor.change(id, {
              durationS: Math.max(DURATION_STEP, durationS + by * DURATION_STEP),
            })
          }
        />
      )}
    </>
  );
}

/** Only between kinds that a workout can already take down; the others come with Session 9. */
function Kind({ item: { id, setType } }: ItemProps) {
  const { t } = useTranslation();
  const editor = useDayEditor();
  if (setType !== 'weight_reps' && setType !== 'reps_only') return null;
  return (
    <Segmented
      accessibilityLabel={t('plan.kind')}
      value={setType}
      onChange={(next) => editor.change(id, { setType: next })}
      options={[
        { value: 'weight_reps', label: t('plan.weightReps') },
        { value: 'reps_only', label: t('plan.repsOnly') },
      ]}
    />
  );
}

function ItemContent({ item }: ItemProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const editor = useDayEditor();
  const exercise = usePlanExercises().find(item.exerciseId);
  const { id } = item;
  return (
    <>
      <Amounts item={item} />
      <Kind item={item} />
      <ListGroup>
        <ListRow
          title={t('plan.unilateral')}
          control={
            <Toggle
              accessibilityLabel={t('plan.unilateral')}
              isOn={item.isUnilateral ?? exercise?.isUnilateral ?? false}
              onChange={(isOn) => editor.change(id, { isUnilateral: isOn })}
            />
          }
        />
      </ListGroup>
      <View style={styles.row}>
        <SecondaryButton
          label={t('plan.replace')}
          symbol="arrow.triangle.swap"
          onPress={() => {
            router.back();
            router.push({ pathname: '/library', params: { mode: 'replace', item: id } });
          }}
          style={styles.half}
        />
      </View>
      <TextButton
        label={t('plan.removeExercise')}
        isDestructive
        onPress={() => {
          router.back();
          editor.removeItem(id);
        }}
      />
    </>
  );
}

/** What can be changed in one exercise of a day. */
export function ItemSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const item = useEditedDay()?.items.find((one) => one.id === id);
  const exercise = usePlanExercises().find(item?.exerciseId ?? '');
  const close = () => router.back();
  return (
    <Sheet title={exercise?.name ?? t('plan.unknown')} closeLabel={t('close')} onClose={close}>
      {item ? <ItemContent item={item} /> : null}
    </Sheet>
  );
}

/** What was trained stays; only the plan forgets the day. */
export function RemoveDaySheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const editor = useDayEditor();
  const remove = () => {
    router.dismissTo('/plan');
    editor.remove();
  };
  return (
    <Sheet title={t('plan.removeTitle')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="paragraph" color="textSecondary" style={styles.note}>
        {t('plan.removeNote')}
      </Text>
      <TextButton label={t('plan.removeDay')} isDestructive onPress={remove} />
      <SecondaryButton label={t('workout.keep')} onPress={() => router.back()} />
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row', gap: spacing.x10 },
  half: { flex: 1 },
  note: { marginBottom: spacing.x8 },
}));
