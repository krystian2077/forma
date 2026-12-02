import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useToday } from '@/composition/useToday';
import { formatNumber } from '@/platform/format/format';
import { ListGroup, ListRow, PrimaryButton, Sheet, Text, TextButton, useHaptics } from '@/ui';

import {
  changeCircumference,
  changeOf,
  PARTS,
  startingCircumference,
  type Part,
} from '../domain/circumference';
import { Dial } from './Dial';
import { useBodyWeightStore, useCircumferences } from './ProfileContext';

const MM_PER_CM = 10;
const cm = (mm: number) => formatNumber(mm / MM_PER_CM);

/** Obwody: what a tape says, part by part; no goals and no colours of judgement (docs/22 §7). */
export function CircumferenceSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const haptics = useHaptics();
  const today = useToday().toString();
  const store = useBodyWeightStore();
  const all = useCircumferences();
  const [part, setPart] = useState<Part | null>(null);
  const [mm, setMm] = useState(0);
  if (part) {
    return (
      <Sheet title={t(`me.parts.${part}`)} closeLabel={t('close')} onClose={() => setPart(null)}>
        <Dial
          value={cm(mm)}
          unit={t('me.cm')}
          steps={[
            { label: t('me.byCm'), text: '1', by: 2 },
            { label: t('me.byHalfCm'), text: '0,5', by: 1 },
          ]}
          onChange={(by) => setMm(changeCircumference(mm, by))}
        />
        <PrimaryButton
          label={t('plan.save')}
          isQuiet
          onPress={() => {
            store.measure(today, part, mm);
            haptics.setSaved();
            setPart(null);
          }}
        />
      </Sheet>
    );
  }
  return (
    <Sheet title={t('me.circumferences')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="subhead" color="textSecondary">
        {t('me.circumferencesNote')}
      </Text>
      <ListGroup>
        {PARTS.map((one) => {
          const own = all.filter((measured) => measured.part === one);
          const last = own.at(-1);
          const change = changeOf(all, one);
          const difference = change ? change.last - change.first : 0;
          const since =
            change && difference !== 0
              ? t('me.sinceFirst', {
                  change: `${difference > 0 ? '+' : '−'}${cm(Math.abs(difference))}`,
                })
              : '';
          return (
            <ListRow
              key={one}
              title={t(`me.parts.${one}`)}
              {...(since ? { subtitle: since } : {})}
              value={last ? `${cm(last.mm)}\u00a0${t('me.cm')}` : t('me.none')}
              onPress={() => {
                setMm(startingCircumference(all, one));
                setPart(one);
              }}
            />
          );
        })}
      </ListGroup>
      <TextButton label={t('close')} onPress={() => router.back()} />
    </Sheet>
  );
}
