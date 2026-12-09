import { radius, size } from '@forma/design';
import { useTranslation } from 'react-i18next';

import { useWorkout } from '@/features/workout';
import { makeStyles, Symbol, Touchable, useHaptics } from '@/ui';

import { needsOf } from './voiceSet';
import { useVoiceEntry } from './VoiceContext';

const ICON = 17;

/** Beside "Jak seria" (SeriaPelna). Only for a set of weight or reps: time is typed. */
export function MicButton() {
  const { t } = useTranslation();
  const styles = useStyles();
  const voice = useVoiceEntry();
  const haptics = useHaptics();
  const canSay = useWorkout((view) => needsOf(view?.draft ?? null) !== null);
  if (!canSay) return null;
  const listen = () => {
    haptics.selection();
    void voice.open();
  };
  return (
    <Touchable
      accessibilityLabel={t('voice.mic')}
      scale="primary"
      onPress={listen}
      style={styles.button}
    >
      <Symbol name="mic" size={ICON} color="text" />
    </Touchable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  button: {
    width: size.shortcutButton,
    height: size.shortcutButton,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
