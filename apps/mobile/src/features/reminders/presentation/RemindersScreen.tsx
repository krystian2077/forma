import { layout, radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking, TextInput, View } from 'react-native';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { usePlanTexts } from '@/features/plan';
import {
  Card,
  makeStyles,
  PrimaryButton,
  ScreenPush,
  SectionHeader,
  SettingsGroup,
  Text,
  TextButton,
  TimePicker,
  Toggle,
  Touchable,
  useHaptics,
  useTheme,
} from '@/ui';

import { canAdd, toTime, type Reminder } from '../domain/schedule';
import { useReminders, useReminderStore } from './ReminderContext';

const WEEK: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];
const LONGEST = 60;
const EIGHT = 8;
const DAY = 36;

function useWhen() {
  const { t } = useTranslation();
  const { weekdays } = usePlanTexts();
  return (reminder: Reminder) => {
    const days =
      reminder.weekdays.length === WEEK.length ? t('reminders.daily') : weekdays(reminder.weekdays);
    return `${days} · ${reminder.time.slice(0, 5)}`;
  };
}

function Row({ reminder }: { readonly reminder: Reminder }) {
  const router = useRouter();
  const styles = useStyles();
  const store = useReminderStore();
  const when = useWhen();
  const { id, title, isEnabled } = reminder;
  return (
    <View style={styles.row}>
      <Touchable
        accessibilityLabel={`${title}, ${when(reminder)}`}
        scale="card"
        onPress={() => router.push({ pathname: '/settings/reminder', params: { id } })}
        style={styles.texts}
      >
        <Text>{title}</Text>
        <Text variant="footnote" color="textSecondary">
          {when(reminder)}
        </Text>
      </Touchable>
      <Toggle
        accessibilityLabel={title}
        isOn={isEnabled}
        onChange={(isOn) => store.setEnabled(id, isOn)}
      />
    </View>
  );
}

/** Looked at again when the person comes back from the settings of the phone. */
function useIsAllowed(): boolean | null {
  const store = useReminderStore();
  const [isAllowed, setAllowed] = useState<boolean | null>(null);
  const reminders = useReminders();
  useEffect(() => {
    let isHere = true;
    const look = () =>
      void store.isAllowed().then((next) => {
        if (isHere) setAllowed(next);
        if (next) store.start();
      });
    look();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') look();
    });
    return () => {
      isHere = false;
      subscription.remove();
    };
  }, [store, reminders.length]);
  return isAllowed;
}

/** Never an alert: a calm line where the reminders are (docs/06 §1). */
function Refused() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.refused}>
      <Text variant="footnote" color="textSecondary" style={styles.texts}>
        {t('reminders.refused')}
      </Text>
      <TextButton label={t('reminders.openSettings')} onPress={() => void Linking.openSettings()} />
    </View>
  );
}

const morning = (): Date => {
  const date = new Date(2000, 0, 1);
  date.setHours(EIGHT, 0, 0, 0);
  return date;
};

function Days({
  value,
  onToggle,
}: {
  readonly value: readonly IsoWeekday[];
  readonly onToggle: (weekday: IsoWeekday) => void;
}) {
  const styles = useStyles();
  const { weekdayShort, weekdayLong } = usePlanTexts();
  return (
    <View style={styles.days}>
      {WEEK.map((weekday) => {
        const isOn = value.includes(weekday);
        return (
          <Touchable
            key={weekday}
            accessibilityLabel={weekdayLong(weekday)}
            accessibilityState={{ selected: isOn }}
            feedback="selection"
            hitSlop={4}
            onPress={() => onToggle(weekday)}
            style={[styles.day, isOn && styles.dayOn]}
          >
            <Text
              variant="footnoteStrong"
              color={isOn ? 'onAccent' : 'textSecondary'}
              maxFontSizeMultiplier={1.2}
            >
              {weekdayShort(weekday)}
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}

function NewReminder() {
  const { t } = useTranslation();
  const styles = useStyles();
  const haptics = useHaptics();
  const { colors, scheme } = useTheme();
  const store = useReminderStore();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState(morning);
  const [weekdays, setWeekdays] = useState<readonly IsoWeekday[]>(WEEK);
  const toggle = (weekday: IsoWeekday) =>
    setWeekdays(
      weekdays.includes(weekday)
        ? weekdays.filter((one) => one !== weekday)
        : WEEK.filter((one) => one === weekday || weekdays.includes(one)),
    );
  const add = () => {
    void store.add({ title, time: toTime(time), weekdays });
    haptics.setSaved();
    setTitle('');
  };
  return (
    <View style={styles.form}>
      <SectionHeader title={t('reminders.new')} />
      <Card style={styles.card}>
        <TextInput
          accessibilityLabel={t('reminders.what')}
          keyboardAppearance={scheme}
          maxLength={LONGEST}
          placeholder={t('reminders.example')}
          placeholderTextColor={colors.textTertiary}
          returnKeyType="done"
          value={title}
          onChangeText={setTitle}
          style={styles.input}
        />
        <View style={styles.time}>
          <Text style={styles.texts}>{t('reminders.time')}</Text>
          <TimePicker accessibilityLabel={t('reminders.time')} value={time} onChange={setTime} />
        </View>
        <Days value={weekdays} onToggle={toggle} />
      </Card>
      <PrimaryButton
        label={t('reminders.add')}
        isDisabled={!canAdd({ title, weekdays })}
        isQuiet
        onPress={add}
      />
    </View>
  );
}

/** D8 Przypomnienia: only those that somebody made. */
export function RemindersScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const reminders = useReminders();
  const isAllowed = useIsAllowed();
  return (
    <ScreenPush title={t('reminders.title')} backLabel={t('back')}>
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t('reminders.lead')}
      </Text>
      {reminders.length > 0 && isAllowed === false ? <Refused /> : null}
      {reminders.length > 0 ? (
        <SettingsGroup>
          {reminders.map((reminder) => (
            <Row key={reminder.id} reminder={reminder} />
          ))}
        </SettingsGroup>
      ) : null}
      <NewReminder />
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    minHeight: layout.rowMinHeight,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x10,
  },
  texts: { flex: 1, gap: spacing.x2 },
  refused: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10, marginTop: spacing.x12 },
  form: { marginTop: spacing.x22, gap: spacing.x12 },
  card: { padding: spacing.x16, gap: spacing.x14 },
  input: {
    minHeight: layout.minTouchTarget,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: spacing.x14,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
  time: { flexDirection: 'row', alignItems: 'center' },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: {
    minWidth: DAY,
    minHeight: DAY,
    borderRadius: DAY / 2,
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOn: { backgroundColor: colors.accent },
}));
