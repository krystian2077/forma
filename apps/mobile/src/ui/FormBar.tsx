import { layout } from '@forma/design';
import { View } from 'react-native';

import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

interface FormBarProps {
  readonly title: string;
  readonly cancel: string;
  readonly save: string;
  readonly canSave: boolean;
  readonly onCancel: () => void;
  readonly onSave: () => void;
}

/** The top of a screen where nothing is written until it is saved. */
export function FormBar({ title, cancel, save, canSave, onCancel, onSave }: FormBarProps) {
  const styles = useStyles();
  return (
    <View style={styles.bar}>
      <Touchable accessibilityLabel={cancel} hitSlop={12} onPress={onCancel}>
        <Text color="accent">{cancel}</Text>
      </Touchable>
      <Text variant="bodyRowStrong" accessibilityRole="header">
        {title}
      </Text>
      <Touchable
        accessibilityLabel={save}
        accessibilityState={{ disabled: !canSave }}
        disabled={!canSave}
        hitSlop={12}
        onPress={onSave}
      >
        <Text variant="bodyRowStrong" color={canSave ? 'accent' : 'textTertiary'}>
          {save}
        </Text>
      </Touchable>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.minTouchTarget,
    paddingHorizontal: layout.screenMargin,
  },
}));
