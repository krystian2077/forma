import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup, makeStyles, SectionHeader, Text } from '@/ui';

import type { Overview } from '../domain/overview';
import { useWorkoutTexts } from './useWorkoutTexts';

const SHOWN_IN_PLAN = 3;

/** Editing a day joins in Session 7, so the rows do not pretend to lead somewhere. */
export function Upcoming({ upcoming }: Pick<Overview, 'upcoming'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { list, weekdayShort, weekdayLong } = useWorkoutTexts();
  return (
    <View style={styles.section}>
      <SectionHeader title={t('tabs.plan')} />
      <ListGroup>
        {upcoming.map(({ day, weekday }) => {
          const { names, more } = list(day.exercises, SHOWN_IN_PLAN);
          return (
            <View
              key={`${weekday} ${day.id}`}
              accessible
              accessibilityLabel={`${weekdayLong(weekday)}, ${day.name}, ${names} ${more}`}
              style={styles.row}
            >
              <Text
                variant="footnoteStrong"
                color="textSecondary"
                style={styles.rowDay}
                isUppercase
              >
                {weekdayShort(weekday)}
              </Text>
              <View style={styles.rowTexts}>
                <Text variant="bodyRowStrong">{day.name}</Text>
                <View style={styles.rowNames}>
                  <Text
                    variant="footnote"
                    color="textSecondary"
                    numberOfLines={1}
                    style={styles.cut}
                  >
                    {names}
                  </Text>
                  {more ? (
                    <Text variant="footnote" color="textSecondary">
                      {more}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>
          );
        })}
      </ListGroup>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  section: { marginTop: spacing.x26, gap: spacing.x12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x14,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x14,
  },
  rowDay: { minWidth: 36 },
  rowNames: { flexDirection: 'row', gap: spacing.x4 },
  cut: { flexShrink: 1 },
  rowTexts: { flex: 1, gap: spacing.x2 },
}));
