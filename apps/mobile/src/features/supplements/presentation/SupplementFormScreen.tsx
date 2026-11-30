import { ACCENT_NAMES, layout, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { usePlanTexts } from '@/features/plan';
import {
  Chip,
  FormBar,
  FormField,
  FormPart,
  makeStyles,
  Segmented,
  TextButton,
  useHaptics,
} from '@/ui';

import {
  abbrOf,
  DAYS,
  isComplete,
  TIMES,
  UNITS,
  usualTime,
  type SupplementForm,
} from '../domain/supplement';
import { Optional, type PartProps } from './OptionalPart';
import { useAskForReminders, useCabinet, useSupplementStore } from './SupplementContext';
import { useSupplementTexts } from './useSupplementTexts';

const THOUSAND = 1000;
const LONGEST_NAME = 60;
const LONGEST_NOTE = 300;
const WEEK: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];

/** What most people take, with the usual dose, so that one touch fills the form. */
const KNOWN = [
  { key: 'creatine', abbr: 'Cr', color: 'blue', dose: 5000, unit: 'g', when: 'morning' },
  { key: 'vitaminD', abbr: 'D', color: 'orange', dose: 2_000_000, unit: 'IU', when: 'lunch' },
  { key: 'magnesium', abbr: 'Mg', color: 'purple', dose: 200_000, unit: 'mg', when: 'evening' },
  { key: 'omega3', abbr: 'Ω3', color: 'mint', dose: 2000, unit: 'caps', when: 'lunch' },
  { key: 'protein', abbr: 'B', color: 'pink', dose: 30_000, unit: 'g', when: 'post' },
] as const;

const EMPTY: SupplementForm = {
  name: '',
  abbr: '',
  color: 'blue',
  dose: 0,
  unit: 'g',
  when: 'morning',
  time: usualTime('morning'),
  days: 'daily',
  weekdays: [],
  hasReminder: false,
  left: null,
  note: '',
};

/** "2,5" is 2500 thousandths; anything else is nothing. */
export function doseOf(text: string): number {
  const match = /^(\d{1,6})(?:[.,](\d{1,3}))?$/.exec(text.trim());
  if (!match) return 0;
  return Number(match[1]) * THOUSAND + Number((match[2] ?? '').padEnd(3, '0'));
}

const doseText = (dose: number): string =>
  dose === 0 ? '' : String(dose / THOUSAND).replace('.', ',');

function Name({ form: { name }, onChange, onKnown }: PartProps & { onKnown: () => void }) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <FormPart title={t('supplements.name')}>
      <FormField
        label={t('supplements.name')}
        value={name}
        maxLength={LONGEST_NAME}
        onChange={(next) => onChange({ name: next, abbr: abbrOf(next) })}
      />
      <View style={styles.chips}>
        {KNOWN.map(({ key, ...known }) => {
          const title = t(`supplements.known.${key}`);
          return (
            <Chip
              key={key}
              label={title}
              isSelected={title === name}
              onPress={() => {
                onChange({ ...known, name: title, time: usualTime(known.when) });
                onKnown();
              }}
            />
          );
        })}
      </View>
    </FormPart>
  );
}

function Dose({ form, onChange }: PartProps) {
  const { t } = useTranslation();
  const { unitText } = useSupplementTexts();
  const [text, setText] = useState(doseText(form.dose));
  return (
    <FormPart title={t('supplements.dose')}>
      <FormField
        label={t('supplements.dose')}
        value={text}
        isNumber
        onChange={(next) => {
          setText(next);
          onChange({ dose: doseOf(next) });
        }}
      />
      <Segmented
        accessibilityLabel={t('supplements.unitTitle')}
        value={form.unit}
        onChange={(unit) => onChange({ unit })}
        options={UNITS.map((value) => ({ value, label: unitText(value) }))}
      />
    </FormPart>
  );
}

function When({ form: { when, days, weekdays }, onChange }: PartProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { weekdayShort } = usePlanTexts();
  const toggle = (weekday: IsoWeekday) =>
    onChange({
      weekdays: WEEK.filter((one) =>
        one === weekday ? !weekdays.includes(one) : weekdays.includes(one),
      ),
    });
  return (
    <>
      <FormPart title={t('supplements.whenTitle')}>
        <View style={styles.chips}>
          {TIMES.map((one) => (
            <Chip
              key={one}
              label={t(`supplements.when.${one}`)}
              isSelected={one === when}
              onPress={() =>
                onChange({
                  when: one,
                  time: usualTime(one),
                  ...(usualTime(one) ? {} : { hasReminder: false }),
                })
              }
            />
          ))}
        </View>
      </FormPart>
      <FormPart title={t('supplements.daysTitle')}>
        <Segmented
          accessibilityLabel={t('supplements.daysTitle')}
          value={days}
          onChange={(next) => onChange({ days: next })}
          options={DAYS.map((value) => ({ value, label: t(`supplements.days.${value}`) }))}
        />
        {days === 'weekdays' ? (
          <View style={styles.chips}>
            {WEEK.map((weekday) => (
              <Chip
                key={weekday}
                label={weekdayShort(weekday)}
                isSelected={weekdays.includes(weekday)}
                onPress={() => toggle(weekday)}
              />
            ))}
          </View>
        ) : null}
      </FormPart>
    </>
  );
}

function Colors({ form: { color }, onChange }: PartProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <FormPart title={t('supplements.color')}>
      <View style={styles.chips}>
        {ACCENT_NAMES.map((name) => (
          <Chip
            key={name}
            label={t(`accent.${name}`)}
            isSelected={name === color}
            onPress={() => onChange({ color: name })}
          />
        ))}
      </View>
    </FormPart>
  );
}

/** SuplementDodaj, and the same for correcting. */
export function SupplementFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const { top, bottom } = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const store = useSupplementStore();
  const ask = useAskForReminders();
  const known = useCabinet().supplements.find((one) => one.id === id);
  const [form, setForm] = useState<SupplementForm>(known ?? EMPTY);
  // A field that keeps its own text begins anew when a chip fills the form.
  const [filled, setFilled] = useState(0);
  const change = (next: Partial<SupplementForm>) => setForm((now) => ({ ...now, ...next }));
  const save = () => {
    store.save(known?.id ?? null, form);
    haptics.setSaved();
    if (form.hasReminder) ask();
    router.back();
  };
  const remove = () => {
    if (!known) return;
    store.remove(known.id);
    router.dismissTo('/supplements');
  };
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <FormBar
        title={t(known ? 'supplements.edit' : 'supplements.new')}
        cancel={t('workout.cancel')}
        save={t(known ? 'plan.save' : 'supplements.addShort')}
        canSave={isComplete(form)}
        onCancel={() => router.back()}
        onSave={save}
      />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x34 }]}
      >
        <Name form={form} onChange={change} onKnown={() => setFilled((count) => count + 1)} />
        <Dose key={filled} form={form} onChange={change} />
        <When form={form} onChange={change} />
        <Optional form={form} onChange={change} />
        <Colors form={form} onChange={change} />
        <FormPart title={t('supplements.note')}>
          <FormField
            label={t('supplements.note')}
            value={form.note}
            maxLength={LONGEST_NOTE}
            onChange={(note) => change({ note })}
          />
        </FormPart>
        {known ? (
          <TextButton label={t('supplements.remove')} isDestructive onPress={remove} />
        ) : null}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x8 },
}));
