import { radius, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useWorkout, useWorkoutStore } from '@/features/workout';
import { makeStyles, Text, Touchable } from '@/ui';

const MOST_SCALE = 1.35;

/** Superseria: whose turn it is, and how many sets everybody has done. */
export function SupersetStrip() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const superset = useWorkout((view) => view?.superset ?? null);
  if (!superset) return null;
  return (
    <View style={styles.strip}>
      {superset.members.map(({ index, label, name, done, isHere }) => (
        <Touchable
          key={index}
          accessibilityLabel={t('workout.superset.member', { label, name, done })}
          accessibilityState={{ selected: isHere }}
          feedback="selection"
          hitSlop={6}
          onPress={() => store.go(index)}
          style={[styles.member, isHere && styles.here]}
        >
          <Text
            variant="captionStrong"
            color={isHere ? 'accent' : 'textSecondary'}
            numberOfLines={1}
            maxFontSizeMultiplier={MOST_SCALE}
          >
            {label} · {name}
          </Text>
        </Touchable>
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x6 },
  member: {
    maxWidth: '100%',
    minHeight: 30,
    justifyContent: 'center',
    paddingHorizontal: spacing.x10,
    borderRadius: radius.chip,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
  here: { backgroundColor: colors.accentTint },
}));
