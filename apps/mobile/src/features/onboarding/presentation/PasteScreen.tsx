import { layout, radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { useExerciseSearch, type Exercise } from '@/features/library';
import { parsePlan, usePlanTexts } from '@/features/plan';
import { formatNumber } from '@/platform/format/format';
import {
  Card,
  Chip,
  CheckCircle,
  makeStyles,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  Text,
  useHaptics,
  useTheme,
} from '@/ui';

import { OWN, recognize, type Recognized, type RecognizedDay } from '../application/pasted';
import { useKeepPasted } from './useKeepPasted';
import type { ReadOutcome } from './useReadPaper';

const GRAMS = 1000;
const LONGEST = 20_000;
const NBSP = '\u00a0';

interface LineProps {
  readonly recognized: Recognized<Exercise>;
  readonly onChoose: (key: string, chosen: string) => void;
}

function useAmountText() {
  const { amount: amountText } = usePlanTexts();
  return ({ line }: Recognized<Exercise>) =>
    [
      line.amount ? amountText(line.amount) : '',
      line.grams === null ? '' : `${formatNumber(line.grams / GRAMS)}${NBSP}kg`,
    ].filter(Boolean);
}

const nameOf = ({ match, chosen, line }: Recognized<Exercise>): string => {
  const known =
    match.kind === 'sure' ? [match.exercise] : match.kind === 'unsure' ? match.candidates : [];
  return known.find(({ id }) => id === chosen)?.shortName ?? line.name;
};

function Line({ recognized, onChoose }: LineProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const amountOf = useAmountText();
  const { key, match, chosen, line } = recognized;
  const name = nameOf(recognized);
  const isSure = match.kind === 'sure';
  const source = isSure && name.toLowerCase() !== line.name.toLowerCase();
  const notes = [
    ...amountOf(recognized),
    ...(source ? [t('paste.from', { text: line.name })] : []),
    ...(match.kind === 'unsure' ? [t('paste.which')] : []),
    ...(match.kind === 'unknown' ? [t('paste.new')] : []),
  ];
  return (
    <View style={styles.line}>
      {isSure ? (
        <CheckCircle isChecked />
      ) : (
        <View style={styles.question}>
          <Text variant="calloutStrong" color="onAccent">
            {match.kind === 'unsure' ? '?' : '+'}
          </Text>
        </View>
      )}
      <View style={styles.texts}>
        <Text variant="bodyRowStrong">{name}</Text>
        <Text variant="footnote" color="textSecondary">
          {notes.join(' · ')}
        </Text>
        {match.kind === 'unsure' ? (
          <View style={styles.chips}>
            {match.candidates.map(({ id, shortName }) => (
              <Chip
                key={id}
                label={shortName}
                isSelected={id === chosen}
                onPress={() => onChoose(key, id)}
              />
            ))}
            <Chip
              label={t('paste.other')}
              isSelected={chosen === OWN}
              onPress={() => onChoose(key, OWN)}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

interface DayProps {
  readonly day: RecognizedDay<Exercise>;
  readonly onChoose: LineProps['onChoose'];
}

function Day({ day, onChoose }: DayProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { weekdays } = usePlanTexts();
  const title = [weekdays(day.weekdays as IsoWeekday[]), day.name || t('paste.noName')];
  return (
    <Card style={styles.day}>
      <Text variant="footnoteStrong" color="accent" isUppercase accessibilityRole="header">
        {title.filter(Boolean).join(' · ')}
      </Text>
      {day.lines.map((line) => (
        <Line key={line.key} recognized={line} onChoose={onChoose} />
      ))}
    </Card>
  );
}

/** OnbWklej. */
export function PasteScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const { colors, scheme } = useTheme();
  const search = useExerciseSearch();
  const save = useKeepPasted();
  const { days: daysText, exercises } = usePlanTexts();
  const handed = useLocalSearchParams<{ text?: string; read?: ReadOutcome }>();
  const [text, setText] = useState((handed.text ?? '').slice(0, LONGEST));
  const [choices, setChoices] = useState<ReadonlyMap<string, string>>(new Map());
  const days = useMemo(
    () => recognize(parsePlan(text), (name) => search.match(name), choices),
    [text, search, choices],
  );
  const count = days.reduce((sum, { lines }) => sum + lines.length, 0);
  const choose = (key: string, chosen: string) => setChoices(new Map([...choices, [key, chosen]]));
  const add = () => {
    save(days);
    haptics.success();
    router.dismissTo('/plan');
  };
  return (
    <ScreenPush
      title={t('paste.title')}
      backLabel={t('back')}
      footer={
        <ScreenFooter>
          <PrimaryButton
            label={
              days.length > 0
                ? t('paste.add', { days: daysText(days.length) })
                : t('paste.addNothing')
            }
            isDisabled={days.length === 0}
            isQuiet
            onPress={add}
          />
        </ScreenFooter>
      }
    >
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {handed.read && handed.read !== 'read' ? t(`paste.read.${handed.read}`) : t('paste.lead')}
      </Text>
      <TextInput
        accessibilityLabel={t('paste.title')}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardAppearance={scheme}
        maxLength={LONGEST}
        multiline
        placeholder={t('paste.example')}
        placeholderTextColor={colors.textTertiary}
        spellCheck={false}
        value={text}
        onChangeText={setText}
        style={styles.input}
      />
      {days.length > 0 ? (
        <View style={styles.found}>
          <View style={styles.head}>
            <Text variant="footnoteStrong" color="textSecondary" isUppercase>
              {t('paste.found')}
            </Text>
            <Text variant="footnote" color="textSecondary">
              {`${daysText(days.length)} · ${exercises(count)}`}
            </Text>
          </View>
          {days.map((day, index) => (
            <Day key={index} day={day} onChoose={choose} />
          ))}
        </View>
      ) : null}
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  input: {
    marginTop: spacing.x14,
    minHeight: 170,
    color: colors.textOnCardDim,
    fontSize: 15,
    lineHeight: 21,
    padding: spacing.x14,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    textAlignVertical: 'top',
  },
  found: { marginTop: spacing.x16, gap: spacing.x10 },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.x4,
  },
  day: { padding: spacing.x14, gap: spacing.x12 },
  line: { flexDirection: 'row', gap: spacing.x12 },
  question: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: spacing.x2, minHeight: layout.minTouchTarget, justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x8, marginTop: spacing.x8 },
}));
