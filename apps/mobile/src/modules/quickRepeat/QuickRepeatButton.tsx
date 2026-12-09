import { radius, size, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';

import { useSetting } from '@/features/settings';
import { useWorkout, useWorkoutStore, valuesText } from '@/features/workout';
import { makeStyles, Symbol, Text, Touchable, useHaptics } from '@/ui';

const ICON = 15;

/** "Jak seria 1: 45 × 12". The fields stay empty until it is touched. */
export function QuickRepeatButton() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const haptics = useHaptics();
  const [offersLast] = useSetting('training.firstSetFromLast');
  // A text, so that typing does not draw the button again.
  const label = useWorkout((view) => {
    const repeat = view?.repeat;
    if (!repeat || (repeat.kind === 'last' && !offersLast)) return '';
    const values = valuesText(repeat.values);
    return repeat.kind === 'last'
      ? t('workout.likeLast', { values })
      : t('workout.likeSet', { number: repeat.number, values });
  });
  if (!label) return null;
  const use = () => {
    store.fill();
    haptics.selection();
  };
  return (
    <Touchable accessibilityLabel={label} scale="primary" onPress={use} style={styles.button}>
      <Symbol name="repeat" size={ICON} color="accent" />
      <Text variant="subheadStrong" numberOfLines={1} style={styles.text}>
        {label}
      </Text>
    </Touchable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  button: {
    flexGrow: 1,
    minHeight: size.shortcutButton,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.x8,
    paddingHorizontal: spacing.x12,
  },
  text: { flexShrink: 1 },
}));
