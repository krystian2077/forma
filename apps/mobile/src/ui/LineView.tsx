import { layout, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';

import { Symbol, type SymbolName } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

interface LineViewProps {
  readonly text: string;
  readonly symbol?: SymbolName;
  readonly action?: {
    readonly label: string;
    readonly spoken?: string;
    readonly onPress: () => void;
  };
  /** Holding the line asks why it is there. */
  readonly onWhy: () => void;
}

/** The line of the day: one text, a fixed place, at most one thing to do. */
export function LineView({ text, symbol, action, onWhy }: LineViewProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <Touchable
      accessibilityLabel={text}
      accessibilityHint={t('line.whyHint')}
      accessibilityActions={[{ name: 'longpress', label: t('line.why') }]}
      onAccessibilityAction={onWhy}
      onLongPress={onWhy}
      feedback="none"
      style={styles.line}
    >
      <Symbol
        name={symbol ?? 'circle.fill'}
        size={symbol ? 14 : 6}
        color={symbol ? 'accent' : 'textTertiary'}
      />
      <Text variant="footnote" color="textSecondary" style={styles.text}>
        {text}
      </Text>
      {action ? (
        <Touchable
          accessibilityLabel={action.spoken ?? action.label}
          hitSlop={12}
          onPress={action.onPress}
        >
          <Text variant="footnoteStrong" color="accent">
            {action.label}
          </Text>
        </Touchable>
      ) : null}
    </Touchable>
  );
}

const useStyles = makeStyles(() => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x8,
    minHeight: layout.minTouchTarget,
    marginTop: spacing.x10,
    paddingHorizontal: layout.titleInset,
  },
  text: { flex: 1 },
}));
