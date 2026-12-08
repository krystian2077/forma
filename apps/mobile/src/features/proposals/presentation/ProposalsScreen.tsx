import { layout, radius, spacing } from '@forma/design';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { formatNumber } from '@/platform/format/format';
import {
  Card,
  EmptyState,
  IconSquare,
  makeStyles,
  Pair,
  PrimaryButton,
  ScreenPush,
  SecondaryButton,
  Text,
  TextButton,
  useHaptics,
  useMotion,
  type SymbolName,
} from '@/ui';

import type { Deload } from '../domain/deload';
import type { ItemProposal, Proposal } from '../domain/rules';
import { useProposals, useProposalStore } from './ProposalContext';

const UNDO_MS = 10_000;
const GRAMS = 1000;

const ICONS: Readonly<Record<Proposal['kind'], SymbolName>> = {
  progression: 'arrow.up',
  plateau: 'arrow.right',
  swap: 'arrow.triangle.swap',
  review: 'chart.bar.fill',
  deload: 'arrow.up',
};

interface Texts {
  readonly title: string;
  readonly detail: string;
  readonly accept: string;
  readonly refuse: string;
}

/** The whole plan, so no exercise in the title: why, and the week it would be. */
function deloadText(t: TFunction, { stalled, drop }: Deload): Texts {
  return {
    title: t('proposals.deload.title'),
    detail: t(`proposals.deload.${stalled > 0 ? 'stalled' : 'fewer'}`, {
      count: stalled,
      percent: drop,
    }),
    accept: t('proposals.fromMonday'),
    refuse: t('proposals.notNow'),
  };
}

/** The exercise, and the day when it is at more than one place of the plan. */
const nameOf = (t: TFunction, one: ItemProposal): string =>
  one.kind === 'progression' && one.dayName !== undefined
    ? t('proposals.atDay', { name: one.name, day: one.dayName })
    : one.name;

function useProposalText() {
  const { t } = useTranslation();
  return (one: Proposal): Texts => {
    if (one.kind === 'deload') return deloadText(t, one);
    const name = nameOf(t, one);
    switch (one.kind) {
      case 'progression': {
        const { sets, reps, why } = one;
        const isDown = why === 'below';
        const kg = formatNumber(one.grams / GRAMS);
        return {
          title: t(`proposals.progression.${isDown ? 'lower' : 'title'}`, { name, kg }),
          detail: t(`proposals.progression.${why === 'earned' || isDown ? why : 'detail'}`, {
            sets,
            reps,
            kg,
          }),
          accept: t('proposals.accept'),
          refuse: t('proposals.later'),
        };
      }
      case 'plateau':
        return {
          title: t('proposals.plateau.title', { name }),
          detail: t('proposals.plateau.detail', { other: one.to.name }),
          accept: t('proposals.replace'),
          refuse: t('proposals.leave'),
        };
      case 'swap':
        return {
          title: t('proposals.swap.title', { name, other: one.to.name }),
          detail: t('proposals.swap.detail'),
          accept: t('proposals.replace'),
          refuse: t('proposals.leave'),
        };
      case 'review': {
        const part = t(`library.part.${one.part as 'back'}`);
        const { partSets, dayName, add } = one;
        return {
          title: t('proposals.review.title'),
          detail: t('proposals.review.detail', { part, sets: partSets, add, name, day: dayName }),
          accept: t('proposals.add'),
          refuse: t('proposals.notNow'),
        };
      }
    }
  };
}

interface ProposalCardProps {
  readonly proposal: Proposal;
  readonly onAccept: () => void;
  readonly onRefuse: () => void;
}

function ProposalCard({ proposal, onAccept, onRefuse }: ProposalCardProps) {
  const styles = useStyles();
  const { title, detail, accept, refuse } = useProposalText()(proposal);
  return (
    <Card cornerRadius={radius.setGrid} style={styles.card}>
      <View style={styles.head}>
        <IconSquare symbol={ICONS[proposal.kind]} size={36} tone="tint" />
        <View style={styles.texts}>
          <Text variant="bodyRowStrong" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="footnote" color="textSecondary">
            {detail}
          </Text>
        </View>
      </View>
      <Pair>
        <PrimaryButton label={accept} isQuiet onPress={onAccept} />
        <SecondaryButton label={refuse} onPress={onRefuse} />
      </Pair>
    </Card>
  );
}

interface DoneProps {
  readonly proposal: Proposal;
  readonly onUndo: () => void;
}

/** In the place of the card, for ten seconds: nothing pops up anywhere. */
function Done({ proposal, onUndo }: DoneProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.setGrid} style={styles.done}>
      <Text variant="callout" color="textSecondary" style={styles.texts}>
        {t(`proposals.done.${proposal.kind}`, {
          name: proposal.kind === 'deload' ? '' : proposal.name,
        })}
      </Text>
      <TextButton label={t('proposals.undo')} onPress={onUndo} />
    </Card>
  );
}

/** Accepted ones stay for a moment where they were, so the list does not jump under a finger. */
function useShown() {
  const open = useProposals();
  const store = useProposalStore();
  const haptics = useHaptics();
  const [done, setDone] = useState<{ proposal: Proposal; place: number } | null>(null);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [done]);
  const rows = [...open];
  if (done) rows.splice(Math.min(done.place, rows.length), 0, done.proposal);
  return {
    rows,
    done,
    accept(proposal: Proposal, place: number) {
      if (!store.accept(proposal)) return;
      haptics.setSaved();
      setDone({ proposal, place });
    },
    refuse: (proposal: Proposal) =>
      proposal.kind === 'progression' ? store.later(proposal) : store.dismiss(proposal),
    undo(proposal: Proposal) {
      setDone(null);
      store.undo(proposal.key);
    },
  };
}

/** Propozycje: the only place where the app proposes anything. */
export function ProposalsScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const isFull = useMotion() === 'full';
  const { rows, done, accept, refuse, undo } = useShown();
  const motion = isFull
    ? { entering: FadeIn, exiting: FadeOut, layout: LinearTransition.springify() }
    : {};
  return (
    <ScreenPush title={t('proposals.title')} backLabel={t('back')}>
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t('proposals.lead')}
      </Text>
      <View style={styles.list}>
        {rows.map((proposal, place) => {
          const isDone = done?.proposal.key === proposal.key;
          return (
            <Animated.View key={`${proposal.key} ${isDone}`} {...motion}>
              {isDone ? (
                <Done proposal={proposal} onUndo={() => undo(proposal)} />
              ) : (
                <ProposalCard
                  proposal={proposal}
                  onAccept={() => accept(proposal, place)}
                  onRefuse={() => refuse(proposal)}
                />
              )}
            </Animated.View>
          );
        })}
        {rows.length === 0 ? (
          <EmptyState
            symbol="sparkles"
            title={t('proposals.none')}
            description={t('proposals.noneNote')}
          />
        ) : null}
      </View>
      <Text variant="footnote" color="textTertiary" align="center">
        {t('proposals.module')}
      </Text>
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  lead: { marginTop: spacing.x6, marginHorizontal: layout.titleInset },
  list: { marginVertical: spacing.x16, gap: spacing.x10 },
  card: { padding: spacing.x16, gap: spacing.x14 },
  head: { flexDirection: 'row', gap: spacing.x12 },
  texts: { flex: 1, minWidth: 0, gap: spacing.x2 },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x10,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x4,
  },
}));
