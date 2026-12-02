import { spacing } from '@forma/design';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSetting } from '@/features/settings';
import { useReminderStore } from '@/features/reminders';
import { ListGroup, ListRow, makeStyles, Text, TimePicker, Toggle } from '@/ui';

const MORNING = '07:00';

const toDate = (time: string): Date => {
  const [hours = 7, minutes = 0] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const toTime = (date: Date): string =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

/** Only for those who ask: a notification in the morning, not on a day already weighed. */
export function WeighInRow() {
  const { t } = useTranslation();
  const styles = useStyles();
  const reminders = useReminderStore();
  const [time, setTime] = useSetting('body.weighIn');
  const title = t('me.weighIn');
  const [isRefused, setRefused] = useState(false);
  const turn = async (isOn: boolean) => {
    if (!isOn) return setTime('');
    const isAllowed = await reminders.request();
    setRefused(!isAllowed);
    if (isAllowed) setTime(MORNING);
  };
  return (
    <View style={styles.box}>
      <ListGroup>
        <ListRow
          title={title}
          subtitle={t(isRefused ? 'settings.restRefused' : 'me.weighInNote')}
          control={
            <Toggle
              accessibilityLabel={title}
              isOn={time !== ''}
              onChange={(isOn) => void turn(isOn).catch(() => undefined)}
            />
          }
        />
        {time ? (
          <ListRow
            title={t('me.weighInAt')}
            control={
              <TimePicker
                accessibilityLabel={t('me.weighInAt')}
                value={toDate(time)}
                onChange={(date) => setTime(toTime(date))}
              />
            }
          />
        ) : null}
      </ListGroup>
    </View>
  );
}

/** "Średnia 72,4 kg": what the weight really does, below the number of today. */
export function TrendLine({ text }: { readonly text: string }) {
  return (
    <Text variant="footnote" color="textSecondary" align="center">
      {text}
    </Text>
  );
}

const useStyles = makeStyles(() => ({ box: { marginTop: spacing.x4 } }));
