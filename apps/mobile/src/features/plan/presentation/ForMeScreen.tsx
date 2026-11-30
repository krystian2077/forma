import { layout, radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  Chip,
  makeStyles,
  Pair,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  Segmented,
  SettingsSectionLabel,
  Text,
  Touchable,
} from '@/ui';

import { DAY_COUNTS, LIMITS, MINUTES } from '../domain/planRequest';
import {
  FIRST_ANSWERS,
  GOALS,
  GROUPS,
  MOST_WANTED,
  toggled,
  toParams,
  WANTED_PARTS,
  type Answers,
} from './forMe';

interface QuestionProps {
  readonly title: string;
  readonly children: ReactNode;
}

function Question({ title, children }: QuestionProps) {
  const styles = useStyles();
  return (
    <View style={styles.question}>
      <SettingsSectionLabel title={title} />
      {children}
    </View>
  );
}

interface PartProps {
  readonly answers: Answers;
  readonly onChange: (change: Partial<Answers>) => void;
}

function Goals({ answers: { goal }, onChange }: PartProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <Pair>
      {GOALS.map((one) => (
        <Touchable
          key={one}
          accessibilityLabel={`${t(`forMe.goal.${one}`)}, ${t(`forMe.goalNote.${one}`)}`}
          accessibilityState={{ selected: one === goal }}
          feedback="selection"
          scale="card"
          onPress={() => onChange({ goal: one })}
          style={[styles.goal, one === goal && styles.chosen]}
        >
          <Text variant="subheadStrong">{t(`forMe.goal.${one}`)}</Text>
          <Text variant="caption" color="textSecondary">
            {t(`forMe.goalNote.${one}`)}
          </Text>
        </Touchable>
      ))}
    </Pair>
  );
}

function Wanted({ answers: { wanted }, onChange }: PartProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const toggle = (part: (typeof WANTED_PARTS)[number]) => {
    const next = toggled(wanted, part);
    // The third one takes the place of the first.
    onChange({ wanted: next.slice(-MOST_WANTED) });
  };
  return (
    <View style={styles.chips}>
      {WANTED_PARTS.map((part) => (
        <Chip
          key={part}
          label={t(`library.part.${part}`)}
          isSelected={wanted.includes(part)}
          onPress={() => toggle(part)}
        />
      ))}
    </View>
  );
}

/** PlanDlaMnie: everything on one screen, with answers that already make sense. */
export function ForMeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const [answers, setAnswers] = useState(FIRST_ANSWERS);
  const change = (next: Partial<Answers>) => setAnswers({ ...answers, ...next });
  const { days, minutes, groups, limits } = answers;
  return (
    <ScreenPush
      title={t('forMe.title')}
      backLabel={t('back')}
      footer={
        <ScreenFooter>
          <PrimaryButton
            label={t('forMe.make')}
            symbol="sparkles"
            onPress={() => router.push({ pathname: '/plan/ready', params: toParams(answers) })}
          />
        </ScreenFooter>
      }
    >
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t('forMe.lead')}
      </Text>
      <Question title={t('forMe.days')}>
        <Segmented
          accessibilityLabel={t('forMe.days')}
          value={String(days)}
          onChange={(next) =>
            change({ days: DAY_COUNTS.find((one) => String(one) === next) ?? days })
          }
          options={DAY_COUNTS.map((one) => ({ value: String(one), label: String(one) }))}
        />
      </Question>
      <Question title={t('forMe.time')}>
        <Segmented
          accessibilityLabel={t('forMe.time')}
          value={String(minutes)}
          onChange={(next) =>
            change({ minutes: MINUTES.find((one) => String(one) === next) ?? minutes })
          }
          options={MINUTES.map((one) => ({
            value: String(one),
            label: t(`forMe.minutes.${one}`),
          }))}
        />
      </Question>
      <Question title={t('forMe.goalTitle')}>
        <Goals answers={answers} onChange={change} />
      </Question>
      <Question title={t('forMe.wanted', { count: MOST_WANTED })}>
        <Wanted answers={answers} onChange={change} />
      </Question>
      <Question title={t('forMe.gym')}>
        <View style={styles.chips}>
          {GROUPS.map((group) => (
            <Chip
              key={group}
              label={t(`forMe.group.${group}`)}
              isSelected={groups.includes(group)}
              onPress={() => change({ groups: toggled(groups, group) })}
            />
          ))}
        </View>
      </Question>
      <Question title={t('forMe.limits')}>
        <View style={styles.chips}>
          {LIMITS.map((limit) => (
            <Chip
              key={limit}
              label={t(`forMe.limit.${limit}`)}
              isSelected={limits.includes(limit)}
              onPress={() => change({ limits: toggled(limits, limit) })}
            />
          ))}
        </View>
      </Question>
      <Text variant="footnote" color="textTertiary" style={styles.lead}>
        {t('forMe.safety')}
      </Text>
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  lead: { marginTop: spacing.x8, marginHorizontal: layout.titleInset },
  question: { marginTop: spacing.x20, gap: spacing.x10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x8 },
  goal: {
    flexGrow: 1,
    padding: spacing.x12,
    gap: spacing.x2,
    borderRadius: radius.cardTile,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.fill1,
  },
  chosen: { borderColor: colors.accent, backgroundColor: colors.accentTint },
}));
