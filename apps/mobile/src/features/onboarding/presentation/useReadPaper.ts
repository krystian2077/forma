import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionSheetIOS } from 'react-native';

import { planOcr } from '@/platform/ocr/planOcr';
import { imagePicker } from '@/platform/photos/pickPhoto';

import { paperText } from '../domain/paperLines';

/** What Wklej says above the text it was handed; nothing when the text speaks for itself. */
export type ReadOutcome = 'read' | 'empty' | 'denied' | 'failed';

const SOURCES = ['camera', 'library'] as const;

/**
 * Zdjęcie kartki: the system camera or picker, then Vision on this phone, then Wklej with what
 * was read (OnbWlasnyStart, R-204). Null when the phone cannot read photos: no row at all.
 */
export function useReadPaper(): { readonly isReading: boolean; readonly start: () => void } | null {
  const { t } = useTranslation();
  const router = useRouter();
  const [isReading, setReading] = useState(false);
  if (!planOcr.isAvailable()) return null;

  const open = (text: string, read: ReadOutcome) => {
    router.back();
    router.push({ pathname: '/plan/paste', params: { text, read } });
  };
  const read = async (source: (typeof SOURCES)[number]) => {
    const picked = await imagePicker.pick(source);
    if (picked.kind === 'canceled') return;
    if (picked.kind === 'denied') return open('', 'denied');
    setReading(true);
    try {
      const text = paperText(await planOcr.recognize(picked.uri));
      open(text, text === '' ? 'empty' : 'read');
    } catch {
      open('', 'failed');
    } finally {
      setReading(false);
    }
  };
  const start = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: [t('ownPlan.camera'), t('ownPlan.library'), t('ownPlan.cancel')],
        cancelButtonIndex: SOURCES.length,
      },
      (index) => {
        const source = SOURCES[index];
        if (source) void read(source);
      },
    );
  return { isReading, start };
}
