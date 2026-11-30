import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { pluralForm } from '@/platform/format/plural';
import { makeStyles, Meter, Text, useLargeText } from '@/ui';

import { ENOUGH_SETS, levelOf, type PartLoad } from '../domain/muscleLoad';

const NAME = 84;
const VALUE = 64;

interface PartBarsProps {
  readonly load: readonly PartLoad[];
  /** Of the part trained most. */
  readonly max: number;
}

/** Sets a week for every part of the body; the line across is where growth begins. */
export function PartBars({ load, max }: PartBarsProps) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const isLarge = useLargeText();
  const top = Math.max(max, ENOUGH_SETS * 2);
  return (
    <View style={styles.bars}>
      {load.map(({ part, sets }) => {
        const level = levelOf(sets);
        const count = t(`workout.sets.${pluralForm(sets, i18n.language)}`, { count: sets });
        const value = level === 'none' ? t('balance.none') : count;
        const name = t(`library.part.${part}`);
        const spoken = t(`balance.level.${level}`);
        return (
          <View
            key={part}
            accessible
            accessibilityLabel={`${name}, ${value}, ${spoken}`}
            style={[styles.row, isLarge && styles.tall]}
          >
            <Text variant="subhead" style={isLarge ? styles.wide : styles.name}>
              {name}
            </Text>
            <Meter
              share={sets / top}
              mark={ENOUGH_SETS / top}
              tone={level === 'little' ? 'warning' : 'accent'}
            />
            <Text
              variant="calloutStrong"
              align="right"
              color={level === 'none' ? 'textTertiary' : level === 'little' ? 'warning' : 'text'}
              style={styles.value}
            >
              {value}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  bars: { gap: spacing.x10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10 },
  tall: { flexWrap: 'wrap' },
  name: { width: NAME },
  wide: { width: '100%' },
  value: { minWidth: VALUE },
}));
