import { layout, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { ListGroup } from './List';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';

interface SettingsGroupProps {
  readonly title?: string;
  readonly detail?: string;
  readonly children: ReactNode;
}

/** Rows under a small heading, as in the settings of the system. */
export function SettingsGroup({ title, detail, children }: SettingsGroupProps) {
  const styles = useStyles();
  return (
    <View style={styles.group}>
      {title ? (
        <View style={styles.head}>
          <Text
            variant="footnoteStrong"
            color="textTertiary"
            isUppercase
            accessibilityRole="header"
          >
            {title}
          </Text>
          {detail ? (
            <Text variant="footnote" color="textTertiary">
              {detail}
            </Text>
          ) : null}
        </View>
      ) : null}
      <ListGroup>{children}</ListGroup>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  group: { marginTop: spacing.x20, gap: spacing.x8 },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: layout.settingsLabelInset,
  },
}));
