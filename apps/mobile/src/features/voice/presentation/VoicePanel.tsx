import { effects, radius, size, spacing } from '@forma/design';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePrimaryAction, useWorkoutStore, type WorkoutStore } from '@/features/workout';
import {
  Card,
  Glow,
  makeStyles,
  Note,
  PrimaryButton,
  SecondaryButton,
  Text,
  useMotion,
} from '@/ui';

import type { VoiceEntry, VoiceState } from '../application/VoiceEntry';
import { useOutcome, type Outcome } from './voiceOutcome';
import { valuesOf } from './voiceSet';
import { useVoiceEntry, useVoiceState } from './VoiceContext';
import { Wave } from './Wave';

const PANEL_BOTTOM = 30;
const ENTER = SlideInDown.springify().damping(24).stiffness(260);

/** Types in what was heard; true when the set is whole and can be saved. */
function fillHeard(store: WorkoutStore, outcome: Outcome): boolean {
  if (outcome.kind === 'repeat') store.fill();
  if (outcome.kind === 'set') fillSet(store, outcome);
  return Object.values(store.view()?.draft?.cells ?? {}).every(Boolean);
}

function fillSet(store: WorkoutStore, outcome: Extract<Outcome, { kind: 'set' }>) {
  const isWarmupRow = store
    .view()
    ?.rows.some(({ state, slot }) => state === 'active' && slot.isWarmup);
  if (outcome.isWarmup && !isWarmupRow) store.addWarmup();
  const draft = store.view()?.draft;
  if (draft) store.fill(valuesOf({ ...outcome.fitted, side: outcome.side }, draft));
}

interface ActionsProps {
  readonly outcome: Outcome;
  readonly voice: VoiceEntry;
}

function Actions({ outcome, voice }: ActionsProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const primary = usePrimaryAction();
  const close = () => voice.close();
  const main = (() => {
    switch (outcome.kind) {
      case 'listening':
        return { label: t('voice.save', { number: '' }).trim(), onPress: undefined };
      case 'set':
      case 'repeat':
        return {
          label: outcome.save,
          onPress: () => {
            // Saved the way the main button saves what was typed.
            if (fillHeard(store, outcome)) primary();
            voice.close();
          },
        };
      case 'skip':
        return {
          label: t('voice.skipConfirm'),
          onPress: () => {
            store.skip();
            voice.close();
          },
        };
      case 'retry':
        return { label: t('voice.again'), onPress: () => void voice.open() };
      case 'denied':
        return { label: t('voice.openSettings'), onPress: () => void Linking.openSettings() };
    }
  })();
  return (
    <View style={styles.actions}>
      <SecondaryButton label={t('voice.cancel')} onPress={close} style={styles.cancel} />
      <PrimaryButton
        label={main.label}
        isDisabled={!main.onPress}
        height={size.workoutButton}
        {...(main.onPress ? { onPress: main.onPress } : {})}
        style={styles.main}
      />
    </View>
  );
}

function Said({ outcome }: { readonly outcome: Outcome }) {
  const { t } = useTranslation();
  const text = outcome.kind === 'denied' ? '' : outcome.text;
  if (text) {
    return (
      <Text variant="quote" align="center" accessibilityLiveRegion="polite">
        {t('voice.quote', { text })}
      </Text>
    );
  }
  if (outcome.kind !== 'listening') return null;
  return (
    <Text variant="subhead" color="textSecondary" align="center">
      {t('voice.hint')}
    </Text>
  );
}

function Chips({ chips }: { readonly chips: readonly string[] }) {
  const { t } = useTranslation();
  const styles = useStyles();
  if (chips.length === 0) return null;
  return (
    <View style={styles.chips}>
      {chips.map((chip, index) => (
        <Fragment key={chip}>
          {index > 0 ? (
            <Text variant="subhead" color="textSecondary" accessibilityElementsHidden>
              {t('voice.times')}
            </Text>
          ) : null}
          <Text variant="body" style={styles.chip}>
            {chip}
          </Text>
        </Fragment>
      ))}
    </View>
  );
}

function Heard({ outcome }: { readonly outcome: Outcome }) {
  const note = outcome.kind === 'retry' || outcome.kind === 'denied' ? outcome.note : null;
  return (
    <>
      <Said outcome={outcome} />
      {outcome.kind === 'set' && outcome.mark ? (
        <Text variant="captionCaps" color="accent" isUppercase>
          {outcome.mark}
        </Text>
      ) : null}
      <Chips chips={'chips' in outcome ? outcome.chips : []} />
      {outcome.kind === 'skip' ? (
        <Text variant="bodyRowStrong" align="center">
          {outcome.question}
        </Text>
      ) : null}
      {note ? <Note text={note} tone={outcome.kind === 'denied' ? 'warning' : 'tip'} /> : null}
    </>
  );
}

function OpenPanel({ state }: { readonly state: Exclude<VoiceState, { kind: 'closed' }> }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const voice = useVoiceEntry();
  const motion = useMotion();
  const { bottom } = useSafeAreaInsets();
  const outcome = useOutcome(state);
  const isListening = state.kind === 'listening';
  return (
    <>
      {/* The keys give way, as in Glos: the sets above stay in sight. */}
      <Animated.View
        {...(motion === 'none' ? {} : { entering: FadeIn, exiting: FadeOut })}
        style={styles.backdrop}
      />
      <Animated.View
        {...(motion === 'none'
          ? {}
          : { entering: ENTER, exiting: FadeOut, layout: LinearTransition.springify() })}
        accessibilityViewIsModal
        style={styles.place}
      >
        <Card style={[styles.panel, { paddingBottom: Math.max(bottom, PANEL_BOTTOM) }]}>
          <Glow opacity={effects.glow.soft} style={styles.glow} />
          <Text variant="captionCaps" color="textSecondary" isUppercase>
            {isListening ? t('voice.listening') : t('voice.heard')}
          </Text>
          <Wave isListening={isListening} />
          <Heard outcome={outcome} />
          <Actions outcome={outcome} voice={voice} />
          <Text variant="caption" color="textTertiary" align="center">
            {t('voice.private')}
          </Text>
        </Card>
      </Animated.View>
    </>
  );
}

/** Glos (G3): in place of the keys while listening, until the set is confirmed or dropped. */
export function VoicePanel() {
  const state = useVoiceState();
  return state.kind === 'closed' ? null : <OpenPanel state={state} />;
}

/** From the middle of the screen down, solid well before the keys begin. */
const BACKDROP_TOP = '50%';
const BACKDROP_SOLID = '15%';
const GLOW_WIDTH = 260;
const GLOW_HEIGHT = 160;
const GLOW_TOP = -60;

const useStyles = makeStyles(({ colors }) => ({
  place: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  backdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: BACKDROP_TOP,
    backgroundImage: `linear-gradient(180deg, ${colors.bgTransparent} 0%, ${colors.bg} ${BACKDROP_SOLID})`,
  },
  panel: {
    borderRadius: 0,
    paddingTop: spacing.x22,
    paddingHorizontal: spacing.x20,
    gap: spacing.x14,
    alignItems: 'center',
    borderTopLeftRadius: radius.keypadSheet,
    borderTopRightRadius: radius.keypadSheet,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    top: GLOW_TOP,
    alignSelf: 'center',
    width: GLOW_WIDTH,
    height: GLOW_HEIGHT,
  },
  chips: { flexDirection: 'row', gap: spacing.x8, alignItems: 'center' },
  chip: {
    paddingVertical: spacing.x8,
    paddingHorizontal: spacing.x14,
    borderRadius: radius.valueChip,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.fill1,
  },
  actions: { alignSelf: 'stretch', flexDirection: 'row', gap: spacing.x10, marginTop: spacing.x4 },
  cancel: { paddingHorizontal: spacing.x22, height: size.workoutButton },
  main: { flex: 1 },
}));
