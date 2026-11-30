import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';

import { Glass, makeStyles, Symbol, Text, Touchable } from '@/ui';

const RADIUS = 18;

interface CustomizePillProps {
  readonly label?: string;
  readonly onPress: () => void;
}

/** "Dostosuj": the way to the edit mode that can be seen. */
export function CustomizePill({ label, onPress }: CustomizePillProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const text = label ?? t('cards.customize');
  return (
    <Touchable accessibilityLabel={text} hitSlop={4} onPress={onPress}>
      <Glass cornerRadius={RADIUS} style={styles.pill}>
        <Symbol name="line.3.horizontal" size={13} color="textSecondary" />
        <Text variant="calloutStrong" maxFontSizeMultiplier={1.35}>
          {text}
        </Text>
      </Glass>
    </Touchable>
  );
}

const useStyles = makeStyles(() => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x8,
    minHeight: 36,
    paddingHorizontal: spacing.x14,
  },
}));
