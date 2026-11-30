import { layout, spacing } from '@forma/design';
import { View } from 'react-native';

import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';

interface LargeTitleProps {
  readonly title: string;
  readonly eyebrow?: string;
}

export function LargeTitle({ title, eyebrow }: LargeTitleProps) {
  const styles = useStyles();
  return (
    <View style={styles.title}>
      {eyebrow ? (
        <Text variant="callout" color="textSecondary">
          {eyebrow}
        </Text>
      ) : null}
      <Text variant="largeTitle" accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

interface SectionHeaderProps {
  readonly title: string;
  readonly detail?: string;
}

export function SectionHeader({ title, detail }: SectionHeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text variant="headline" accessibilityRole="header">
        {title}
      </Text>
      {detail ? (
        <Text variant="callout" color="textSecondary">
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

export function SettingsSectionLabel({ title }: { readonly title: string }) {
  const styles = useStyles();
  return (
    <View style={styles.label}>
      <Text variant="footnoteStrong" color="textTertiary" accessibilityRole="header" isUppercase>
        {title}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  title: { paddingHorizontal: layout.titleInset, gap: spacing.x4 },
  section: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.x12,
    paddingHorizontal: layout.titleInset,
  },
  label: { paddingHorizontal: layout.settingsLabelInset },
}));
