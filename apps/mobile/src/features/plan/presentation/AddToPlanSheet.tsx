import { radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatRange } from '@/platform/format/format';
import {
  CheckCircle,
  ListGroup,
  makeStyles,
  PrimaryButton,
  SecondaryButton,
  Sheet,
  Stepper,
  Text,
  Touchable,
  useHaptics,
} from '@/ui';

import { changeReps, changeSets, newItem, type PlanDay } from '../domain/planDay';
import { usePlan, usePlanExercises, usePlanStore } from './PlanContext';
import { usePlanTexts } from './usePlanTexts';

interface DaysProps {
  readonly days: readonly PlanDay[];
  readonly chosen: string;
  readonly onChoose: (id: string) => void;
}

function Days({ days, chosen, onChoose }: DaysProps) {
  const styles = useStyles();
  const { weekdays } = usePlanTexts();
  if (days.length === 0) return null;
  return (
    <ListGroup>
      {days.map(({ id, name, weekdays: on }) => (
        <Touchable
          key={id}
          accessibilityRole="radio"
          accessibilityLabel={[name, weekdays(on)].filter(Boolean).join(', ')}
          accessibilityState={{ checked: id === chosen }}
          feedback="selection"
          scale="card"
          onPress={() => onChoose(id)}
          style={styles.day}
        >
          <View style={styles.texts}>
            <Text variant="bodyRowStrong">{name}</Text>
            {on.length > 0 ? (
              <Text variant="footnote" color="textSecondary">
                {weekdays(on)}
              </Text>
            ) : null}
          </View>
          <CheckCircle isChecked={id === chosen} />
        </Touchable>
      ))}
    </ListGroup>
  );
}

interface HowProps {
  readonly day: PlanDay;
  readonly exerciseId: string;
}

/** How many sets and repetitions, and the button. */
function How({ day, exerciseId }: HowProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const store = usePlanStore();
  const exercise = usePlanExercises().find(exerciseId);
  const { weekdays } = usePlanTexts();
  const [how, setHow] = useState(() =>
    newItem({ id: '', exerciseId, setType: exercise?.setType ?? 'weight_reps' }),
  );
  const { sets, reps } = how;
  const labels = { less: t('plan.less'), more: t('plan.more') };
  const when = day.weekdays.length > 0 ? ` (${weekdays(day.weekdays)})` : '';
  const add = () => {
    if (store.add(day.id, exerciseId, { sets, reps })) haptics.setSaved();
    router.back();
  };
  return (
    <>
      <View style={styles.row}>
        <Stepper
          label={t('plan.setsLabel')}
          value={String(sets)}
          labels={labels}
          onChange={(by) => setHow({ ...how, sets: changeSets(sets, by) })}
          style={styles.half}
        />
        {reps ? (
          <Stepper
            label={t('plan.repsLabel')}
            value={formatRange(...reps)}
            labels={labels}
            onChange={(by) => setHow({ ...how, reps: changeReps(reps, by) })}
            style={styles.half}
          />
        ) : null}
      </View>
      <Text variant="footnote" color="textSecondary">
        {t('plan.atTheEnd')}
      </Text>
      <PrimaryButton
        label={t('plan.addTo', { name: `${day.name}${when}` })}
        isQuiet
        onPress={add}
      />
    </>
  );
}

/** DodajDoPlanu. */
export function AddToPlanSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const { exercise: exerciseId = '' } = useLocalSearchParams<{ exercise: string }>();
  const exercise = usePlanExercises().find(exerciseId);
  const days = usePlan()?.days ?? [];
  const [chosen, setChosen] = useState(days[0]?.id ?? '');
  const day = days.find(({ id }) => id === chosen);

  const startNew = () => {
    router.back();
    router.push({ pathname: '/plan/day/[id]', params: { id: 'new', exercise: exerciseId } });
  };
  return (
    <Sheet title={t('plan.addToPlan')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="subhead" color="textSecondary">
        {exercise?.name ?? ''}
      </Text>
      <Days days={days} chosen={chosen} onChoose={setChosen} />
      {day ? <How day={day} exerciseId={exerciseId} /> : null}
      <SecondaryButton label={t('plan.newDay')} symbol="plus" onPress={startNew} />
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    paddingHorizontal: spacing.x14,
    paddingVertical: spacing.x10,
    borderRadius: radius.cardSmall,
  },
  texts: { flex: 1, gap: spacing.x2 },
  row: { flexDirection: 'row', gap: spacing.x10 },
  half: { flex: 1 },
}));
