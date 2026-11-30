import { radius, spacing } from '@forma/design';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Card } from './Card';
import { RollingNumber } from './RollingNumber';
import { Text, type TextColor } from './Text';
import { makeStyles } from './theme/makeStyles';

interface StatTileProps {
  readonly label: string;
  readonly value: string;
  readonly unit?: string;
  readonly isRolling?: boolean;
  readonly color?: TextColor;
  readonly style?: StyleProp<ViewStyle>;
}

export function StatTile({
  label,
  value,
  unit,
  isRolling = false,
  color = 'text',
  style,
}: StatTileProps) {
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.cardSmall} style={[styles.tile, style]}>
      <View accessible accessibilityLabel={`${label}, ${value}${unit ? ` ${unit}` : ''}`}>
        <Text variant="footnote" color="textSecondary">
          {label}
        </Text>
        <View style={styles.value}>
          {isRolling ? (
            <RollingNumber text={value} variant="title3" />
          ) : (
            <Text variant="title3" color={color}>
              {value}
            </Text>
          )}
          {unit ? (
            <Text variant="callout" color="textSecondary">
              {unit}
            </Text>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  tile: { padding: spacing.x14 },
  value: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.x4, marginTop: spacing.x4 },
}));
