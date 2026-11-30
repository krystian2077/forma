import { radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import {
  Card,
  Glass,
  ListGroup,
  makeStyles,
  Note,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  SectionHeader,
  Text,
  Touchable,
  useHaptics,
  useMotion,
} from '@/ui';

import { minutesOf } from '../domain/planDay';
import { repsOf, type Program, type ProgramDay } from '../domain/program';
import { useDayEditor, usePlan, usePlanExercises, usePlanStore, usePrograms } from './PlanContext';
import { usePlanTexts } from './usePlanTexts';
import { formatRange } from '@/platform/format/format';

interface DayProps {
  readonly program: Program;
  readonly day: ProgramDay;
  readonly number: number;
  readonly isOpen: boolean;
  readonly onToggle: () => void;
}

/** What touching the button of a day does: into the plan, or into the day being edited. */
function useTake(program: Program, day: ProgramDay) {
  const router = useRouter();
  const haptics = useHaptics();
  const store = usePlanStore();
  const editor = useDayEditor();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const [isTaken, setIsTaken] = useState(false);
  const take = () => {
    if (mode === 'choose') {
      if (editor.addAll(day.items) === 0) return;
      haptics.setSaved();
      router.dismiss(2);
      return;
    }
    if (!store.take(program, day.key)) return;
    haptics.setSaved();
    setIsTaken(true);
  };
  return { isTaken, take, isChoosing: mode === 'choose' };
}

function Day({ program, day, number, isOpen, onToggle }: DayProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const exercises = usePlanExercises();
  const { exercises: count, minutes, amount } = usePlanTexts();
  const isFull = useMotion() === 'full';
  const { isTaken, take, isChoosing } = useTake(program, day);
  const title = `${t('plan.day', { number })} · ${day.name}`;
  const meta = `${count(day.items.length)} · ${minutes(minutesOf(day.items))}`;
  const label = isTaken ? t('plan.taken') : t(isChoosing ? 'plan.takeExercises' : 'plan.takeDay');
  return (
    <Animated.View
      {...(isFull ? { layout: LinearTransition.duration(220) } : {})}
      style={styles.day}
    >
      <View style={styles.head}>
        <Touchable
          accessibilityLabel={`${title}, ${meta}`}
          accessibilityState={{ expanded: isOpen }}
          feedback="selection"
          scale="card"
          onPress={onToggle}
          style={styles.texts}
        >
          <Text variant="bodyRowStrong">{title}</Text>
          <Text variant="footnote" color="textSecondary">
            {meta}
          </Text>
        </Touchable>
        <Touchable
          accessibilityLabel={`${label}: ${day.name}`}
          accessibilityState={{ disabled: isTaken }}
          disabled={isTaken}
          hitSlop={6}
          onPress={take}
        >
          <Glass cornerRadius={radius.chip} style={styles.take}>
            <Text variant="calloutStrong" color={isTaken ? 'textSecondary' : 'accent'}>
              {label}
            </Text>
          </Glass>
        </Touchable>
      </View>
      {isOpen ? (
        <Animated.View {...(isFull ? { entering: FadeIn.duration(180) } : {})} style={styles.items}>
          {day.items.map((item, index) => (
            <View key={index} accessible style={styles.item}>
              <Text variant="subhead" style={styles.texts}>
                {exercises.byKey(item.exercise)?.name ?? t('plan.unknown')}
              </Text>
              <Text variant="subhead" color="textSecondary">
                {amount(item)}
              </Text>
            </View>
          ))}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function Chips({ program }: { readonly program: Program }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { days, weeks, level } = usePlanTexts();
  const reps = repsOf(program);
  const chips = [
    days(program.daysPerWeek),
    weeks(program.weeks),
    ...(reps ? [`${formatRange(...reps)} ${t('workout.grid.reps')}`] : []),
    level(program.level),
  ];
  return (
    <View style={styles.chips}>
      {chips.map((chip) => (
        <View key={chip} style={styles.chip}>
          <Text variant="footnoteStrong" color="textOnCardDim">
            {chip}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Use({ program }: { readonly program: Program }) {
  const { t } = useTranslation();
  const router = useRouter();
  const haptics = useHaptics();
  const store = usePlanStore();
  const hasPlan = (usePlan()?.days.length ?? 0) > 0;
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  if (mode === 'choose') return null;
  const use = () => {
    if (!store.use(program)) return;
    haptics.workoutEnd();
    router.dismissTo('/plan');
  };
  return (
    <ScreenFooter>
      <PrimaryButton label={t('plan.useAll')} isQuiet onPress={use} />
      {hasPlan ? (
        <Text variant="footnote" color="textTertiary" align="center">
          {t('plan.willArchive')}
        </Text>
      ) : null}
    </ScreenFooter>
  );
}

function Content({ program }: { readonly program: Program }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [open, setOpen] = useState<string | null>(program.days[0]?.key ?? null);
  return (
    <ScreenPush title={program.name} backLabel={t('back')} footer={<Use program={program} />}>
      <Chips program={program} />
      <Note text={program.why} />
      <View style={styles.section}>
        <SectionHeader title={t('plan.trainingDays')} detail={t('plan.touchDay')} />
        <ListGroup>
          {program.days.map((day, index) => (
            <Day
              key={day.key}
              program={program}
              day={day}
              number={index + 1}
              isOpen={open === day.key}
              onToggle={() => setOpen(open === day.key ? null : day.key)}
            />
          ))}
        </ListGroup>
      </View>
      <Card style={styles.safety}>
        <Text variant="footnote" color="textSecondary">
          {program.safety}
        </Text>
      </Card>
    </ScreenPush>
  );
}

/** PlanSzczegoly. */
export function ProgramScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const program = usePrograms().find((one) => one.id === id);
  return program ? (
    <Content program={program} />
  ) : (
    <ScreenPush title="" backLabel={t('back')}>
      {null}
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x6, marginVertical: spacing.x12 },
  chip: {
    paddingHorizontal: spacing.x10,
    paddingVertical: spacing.x6,
    borderRadius: radius.segmentSmall,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
  section: { marginTop: spacing.x20, gap: spacing.x10 },
  day: { paddingHorizontal: spacing.x16, paddingVertical: spacing.x14, gap: spacing.x12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10 },
  texts: { flex: 1, gap: spacing.x2 },
  take: { paddingHorizontal: spacing.x12, paddingVertical: spacing.x6 },
  items: { gap: spacing.x8 },
  item: { flexDirection: 'row', gap: spacing.x10 },
  safety: { marginTop: spacing.x14, padding: spacing.x14 },
}));
