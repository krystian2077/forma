import { effects, layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Slot } from '@/composition/modules';
import { useSetting } from '@/features/settings';
import { formatLongDate } from '@/platform/format/format';
import {
  AccentSurface,
  Appear,
  Card,
  Glow,
  InvertedButton,
  makeStyles,
  SecondaryButton,
  Symbol,
  Text,
  useAnnouncement,
} from '@/ui';

import type { Summary } from '../application/summary';
import { blocksOf, parseLayout, type Block } from '../domain/summaryLayout';
import { SummaryProvider } from './HistoryContext';
import { FirstNote, SummaryBlock } from './SummaryParts';
import { useHistoryTexts } from './useHistoryTexts';

const MARK = { width: 56, icon: 26, radius: 18 };
const FIRST_MARK = { width: 76, icon: 32, radius: 38 };
const FIRST_BLOCKS: readonly Block[] = [
  { kind: 'tiles', tiles: ['time', 'volume', 'sets'] },
  { kind: 'badges' },
];
const MINUTE = 60;

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

function Head({ summary }: { readonly summary: Summary }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { sets } = useHistoryTexts();
  const { workout, isFirst } = summary;
  const mark = isFirst ? FIRST_MARK : MARK;
  const title = t(isFirst ? 'summary.firstTitle' : 'summary.title');
  const detail = isFirst
    ? [
        workout.name,
        t('summary.minutes', { count: Math.floor(workout.seconds / MINUTE) }),
        sets(workout.sets),
      ]
    : [workout.name, lowerFirst(formatLongDate(workout.date))];
  useAnnouncement(title);
  return (
    <View style={[styles.head, isFirst && styles.firstHead]}>
      {isFirst ? <Glow opacity={effects.glow.strong} style={styles.glow} /> : null}
      <AccentSurface
        cornerRadius={mark.radius}
        style={[styles.mark, { width: mark.width, height: mark.width }]}
      >
        <Symbol name="checkmark" size={mark.icon} color="onAccent" weight="bold" />
      </AccentSurface>
      <Text variant="title2" align="center" accessibilityRole="header">
        {title}
      </Text>
      <Text variant="subhead" color="textSecondary" align="center">
        {detail.join(' · ')}
      </Text>
    </View>
  );
}

function useBlocks(isFirst: boolean): readonly Block[] {
  const [layoutText] = useSetting('summary.sections');
  const [hasReady] = useSetting('summary.repsInfo');
  if (isFirst) return FIRST_BLOCKS;
  return blocksOf(parseLayout(layoutText)).filter(({ kind }) => kind !== 'ready' || hasReady);
}

interface ContentProps {
  readonly summary: Summary;
  readonly onDone: () => void;
  readonly onKeep: () => void;
}

function Content({ summary, onDone, onKeep }: ContentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  const { isFirst } = summary;
  const blocks = useBlocks(isFirst);
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: top + spacing.x6 }]}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <Appear>
          <Head summary={summary} />
        </Appear>
        {blocks.map((block, index) => (
          <Appear key={block.kind} index={index + 1}>
            <SummaryBlock block={block} />
          </Appear>
        ))}
        <Slot name="summary.end" />
        {summary.workout.planDayId === null ? (
          <Appear index={blocks.length + 1}>
            <KeepAsDay onKeep={onKeep} />
          </Appear>
        ) : null}
        {isFirst ? (
          <Appear index={blocks.length + 2}>
            <FirstNote />
          </Appear>
        ) : null}
      </ScrollView>
      <View style={[styles.buttons, { paddingBottom: Math.max(bottom, spacing.x20) }]}>
        {isFirst ? null : (
          <SecondaryButton
            label={t('summary.customize')}
            onPress={() => router.push('/workout/customize')}
          />
        )}
        <InvertedButton label={t('done')} onPress={onDone} style={styles.done} />
      </View>
    </View>
  );
}

/** OnbZapiszJakoPlan: asked only here, only once, and only about a workout that is in no plan. */
function KeepAsDay({ onKeep }: { readonly onKeep: () => void }) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <Card style={styles.keep}>
      <Text variant="bodyRowStrong">{t('summary.keepTitle')}</Text>
      <Text variant="footnote" color="textSecondary">
        {t('summary.keepNote')}
      </Text>
      <SecondaryButton label={t('summary.keep')} onPress={onKeep} />
    </Card>
  );
}

interface GoneProps {
  readonly onDone: () => void;
}

/** Deleted on another phone in the meantime. */
function Gone({ onDone }: GoneProps) {
  const [leave] = useState(() => onDone);
  useEffect(() => leave(), [leave]);
  return null;
}

interface SummaryScreenProps {
  readonly id: string;
  readonly onDone: () => void;
  /** Makes a day of the plan out of a workout that is in none. */
  readonly onKeep: () => void;
}

/** A6 Podsumowanie, and K3 after the first workout. */
export const SummaryScreen = ({ id, onDone, onKeep }: SummaryScreenProps) => (
  <SummaryProvider id={id}>
    {(summary) =>
      summary ? (
        <Content summary={summary} onDone={onDone} onKeep={onKeep} />
      ) : (
        <Gone onDone={onDone} />
      )
    }
  </SummaryProvider>
);

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: {
    paddingHorizontal: layout.screenMargin,
    paddingBottom: spacing.x20,
  },
  head: { alignItems: 'center', gap: spacing.x8, marginBottom: spacing.x8 },
  firstHead: { marginTop: spacing.x16, gap: spacing.x12, marginBottom: spacing.x10 },
  glow: { position: 'absolute', top: -60, width: 400, height: 260 },
  mark: { alignItems: 'center', justifyContent: 'center' },
  buttons: {
    flexDirection: 'row',
    gap: spacing.x10,
    paddingTop: spacing.x10,
    paddingHorizontal: layout.screenMargin,
  },
  done: { flex: 1 },
  keep: { marginTop: spacing.x16, padding: spacing.x16, gap: spacing.x10 },
}));
