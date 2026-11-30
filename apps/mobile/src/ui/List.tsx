import { layout, spacing } from '@forma/design';
import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from './Card';
import { Symbol } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

export function ListGroup({ children }: { readonly children: ReactNode }) {
  const styles = useStyles();
  return (
    <Card style={styles.group}>
      {Children.toArray(children).map((row, index) => (
        <Fragment key={index}>
          {index > 0 ? <View style={styles.separator} /> : null}
          {row}
        </Fragment>
      ))}
    </Card>
  );
}

// The glyph is about 8 pt wide and centered in its square box.
const CHEVRON_BOX = 14;

interface ListRowProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: ReactNode;
  readonly value?: string;
  /** A control such as Toggle or Segmented. It carries its own accessibility. */
  readonly control?: ReactNode;
  readonly onPress?: () => void;
  /** Does something here, instead of leading somewhere: no chevron. */
  readonly isAction?: boolean;
}

export function ListRow(props: ListRowProps) {
  const { title, subtitle, icon, value, control, onPress, isAction = false } = props;
  const hasChevron = onPress !== undefined && !isAction;
  const styles = useStyles();
  const content = (
    <>
      {icon}
      <View style={styles.texts}>
        <Text>{title}</Text>
        {subtitle ? (
          <Text variant="footnote" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {control}
      {value || hasChevron ? (
        <View style={styles.trailing}>
          {value ? (
            <Text variant="subhead" color="textSecondary">
              {value}
            </Text>
          ) : null}
          {hasChevron ? (
            <Symbol name="chevron.right" size={CHEVRON_BOX} color="textQuaternary" />
          ) : null}
        </View>
      ) : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Touchable
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      onPress={onPress}
      scale="card"
      style={styles.row}
    >
      {content}
    </Touchable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  group: { overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    minHeight: layout.rowMinHeight,
    paddingVertical: spacing.x10,
    paddingHorizontal: spacing.x16,
  },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: spacing.x6 },
  texts: { flex: 1, minWidth: 0, gap: spacing.x2 },
}));
