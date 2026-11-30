import { useTranslation } from 'react-i18next';

import { timeOf, toTime } from '@/features/reminders';
import { ListRow, SettingsGroup, Stepper, TimePicker, Toggle } from '@/ui';

import type { SupplementForm } from '../domain/supplement';

const PACK = 60;
const PACK_STEP = 10;
const MOST_SERVINGS = 1000;

export interface PartProps {
  readonly form: SupplementForm;
  readonly onChange: (change: Partial<SupplementForm>) => void;
}

const dateAt = (time: string): Date => {
  const { hour = 8, minute = 0 } = timeOf(time) ?? {};
  return new Date(2000, 0, 1, hour, minute);
};

/** The hour, a reminder, and what is left in the package. */
export function Optional({ form: { time, hasReminder, left }, onChange }: PartProps) {
  const { t } = useTranslation();
  return (
    <SettingsGroup title={t('supplements.optional')}>
      {time ? (
        <ListRow
          title={t('supplements.time')}
          control={
            <TimePicker
              accessibilityLabel={t('supplements.time')}
              value={dateAt(time)}
              onChange={(next) => onChange({ time: toTime(next) })}
            />
          }
        />
      ) : null}
      {time ? (
        <ListRow
          title={t('supplements.reminder')}
          subtitle={t('supplements.reminderNote')}
          control={
            <Toggle
              accessibilityLabel={t('supplements.reminder')}
              isOn={hasReminder}
              onChange={(next) => onChange({ hasReminder: next })}
            />
          }
        />
      ) : null}
      <ListRow
        title={t('supplements.count')}
        subtitle={t('supplements.countNote')}
        control={
          <Toggle
            accessibilityLabel={t('supplements.count')}
            isOn={left !== null}
            onChange={(next) => onChange({ left: next ? PACK : null })}
          />
        }
      />
      {left === null ? null : (
        <Stepper
          label={t('supplements.servingsLeft')}
          value={String(left)}
          labels={{ less: t('plan.less'), more: t('plan.more') }}
          onChange={(by) =>
            onChange({ left: Math.min(MOST_SERVINGS, Math.max(0, left + by * PACK_STEP)) })
          }
        />
      )}
    </SettingsGroup>
  );
}
