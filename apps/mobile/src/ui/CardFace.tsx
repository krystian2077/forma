import { radius, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card } from './Card';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

interface CardFaceProps {
  readonly title: string;
  readonly value: string;
  /** Beside the title. */
  readonly detail?: string | undefined;
  /** Above the texts of a small card. */
  readonly children?: ReactNode;
  readonly onPress?: (() => void) | undefined;
}

/** A small card: a picture, what it is, and one value. */
export function CardFace({ title, value, detail, children, onPress }: CardFaceProps) {
  const styles = useStyles();
  const face = (
    <Card cornerRadius={radius.card} style={styles.card}>
      {children}
      <View style={styles.texts}>
        <Text variant="footnote" color="textSecondary">
          {title}
        </Text>
        <Text variant="headline" numberOfLines={2}>
          {value}
        </Text>
        {detail ? (
          <Text variant="caption" color="textSecondary" numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
      </View>
    </Card>
  );
  const label = [title, value, detail].filter(Boolean).join(', ');
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} style={styles.face}>
        {face}
      </View>
    );
  }
  return (
    <Touchable accessibilityLabel={label} scale="card" onPress={onPress} style={styles.face}>
      {face}
    </Touchable>
  );
}

const useStyles = makeStyles(() => ({
  face: { flex: 1 },
  card: { flex: 1, padding: spacing.x14, gap: spacing.x12, justifyContent: 'space-between' },
  texts: { gap: spacing.x2 },
}));
