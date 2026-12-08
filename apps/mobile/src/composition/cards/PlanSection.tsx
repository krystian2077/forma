import { radius, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card, makeStyles, Text } from '@/ui';

interface SectionProps {
  readonly title: string;
  readonly detail: string;
  readonly children: ReactNode;
}

/** A section under a plan: a header with a detail on the right, then its content. */
export function Section({ title, detail, children }: SectionProps) {
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.setGrid} style={styles.card}>
      <View style={styles.head}>
        <Text variant="bodyRowStrong" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="callout" color="textSecondary">
          {detail}
        </Text>
      </View>
      {children}
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  card: { padding: spacing.x16, gap: spacing.x12 },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.x8,
  },
}));
