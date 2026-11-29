import { radius, spacing } from '@forma/design';

import { Card } from './Card';
import { IconSquare } from './IconSquare';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';

export function Note({ text }: { readonly text: string }) {
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.cardSmall} style={styles.note}>
      <IconSquare symbol="sparkle" size={26} tone="tint" />
      <Text variant="footnote" color="textBody2" style={styles.text}>
        {text}
      </Text>
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x10,
    paddingVertical: spacing.x12,
    paddingHorizontal: spacing.x14,
  },
  text: { flex: 1 },
}));
