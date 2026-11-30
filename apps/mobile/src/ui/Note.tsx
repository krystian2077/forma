import { radius, spacing } from '@forma/design';

import { Card } from './Card';
import { IconSquare } from './IconSquare';
import { Symbol } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';

interface NoteProps {
  readonly text: string;
  readonly tone?: 'tip' | 'warning';
}

const WARNING = 20;

export function Note({ text, tone = 'tip' }: NoteProps) {
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.cardSmall} style={styles.note}>
      {tone === 'tip' ? (
        <IconSquare symbol="sparkle" size={26} tone="tint" />
      ) : (
        <Symbol name="exclamationmark.triangle" size={WARNING} color="warning" />
      )}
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
