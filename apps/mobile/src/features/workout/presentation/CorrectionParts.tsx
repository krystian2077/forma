import { layout, settingsIconColors, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatClock } from '@/platform/format/format';
import { DateTimePicker, IconSquare, ListGroup, makeStyles, Symbol, Text, Touchable } from '@/ui';

import type { Correction } from '../domain/correction';
import { useCorrectionStore } from './CorrectionContext';

const STEP_MINUTES = 5;
const STEP_ICON = 14;

interface BarProps {
  readonly onCancel: () => void;
  readonly onSave: () => void;
  readonly canSave: boolean;
}

export function Bar({ onCancel, onSave, canSave }: BarProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.bar}>
      <Touchable accessibilityLabel={t('workout.cancel')} hitSlop={12} onPress={onCancel}>
        <Text color="accent">{t('workout.cancel')}</Text>
      </Touchable>
      <Text variant="bodyRowStrong" accessibilityRole="header">
        {t('correction.title')}
      </Text>
      <Touchable
        accessibilityLabel={t('done')}
        accessibilityState={{ disabled: !canSave }}
        disabled={!canSave}
        hitSlop={12}
        onPress={onSave}
      >
        <Text variant="bodyRowStrong" color={canSave ? 'accent' : 'textTertiary'}>
          {t('done')}
        </Text>
      </Touchable>
    </View>
  );
}

interface LineProps {
  readonly title: string;
  readonly icon: ReactNode;
  readonly children: ReactNode;
}

function Line({ title, icon, children }: LineProps) {
  const styles = useStyles();
  return (
    <View style={styles.line}>
      {icon}
      <Text style={styles.grow}>{title}</Text>
      {children}
    </View>
  );
}

function StepButton({ minutes }: { readonly minutes: number }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useCorrectionStore();
  const isLess = minutes < 0;
  return (
    <Touchable
      accessibilityLabel={t(isLess ? 'correction.shorter' : 'correction.longer')}
      feedback="selection"
      hitSlop={7}
      onPress={() => store.lengthen(minutes)}
      style={styles.step}
    >
      <Symbol name={isLess ? 'minus' : 'plus'} size={STEP_ICON} />
    </Touchable>
  );
}

export function When({ startedAt, seconds }: Pick<Correction, 'startedAt' | 'seconds'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useCorrectionStore();
  return (
    <ListGroup>
      <Line
        title={t('correction.start')}
        icon={<IconSquare symbol="calendar" color={ICON_COLORS.date} />}
      >
        <DateTimePicker
          accessibilityLabel={t('correction.start')}
          value={startedAt}
          onChange={store.startAt}
        />
      </Line>
      <Line
        title={t('correction.duration')}
        icon={<IconSquare symbol="timer" color={ICON_COLORS.time} />}
      >
        <View style={styles.stepper}>
          <StepButton minutes={-STEP_MINUTES} />
          <Text variant="subhead" color="textSecondary">
            {formatClock(seconds)}
          </Text>
          <StepButton minutes={STEP_MINUTES} />
        </View>
      </Line>
    </ListGroup>
  );
}

/** docs/03 §2.5: what a row is about, the same with every accent. */
const ICON_COLORS = { date: settingsIconColors.supersets, time: settingsIconColors.rest };

const useStyles = makeStyles(({ colors }) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.minTouchTarget,
    paddingHorizontal: layout.screenMargin,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    minHeight: layout.rowMinHeight,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x10,
  },
  grow: { flex: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10 },
  step: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
