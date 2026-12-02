import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useHistory, useHistoryTexts, useHistoryVersion } from '@/features/history';
import { LineView } from '@/ui';

import type { LineProps } from '../contract/ModuleManifest';

/** A record from today, the newest one; it says nothing on any other day. */
export function RecordLine({ fallback, today }: LineProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { repository, records } = useHistory();
  const version = useHistoryVersion();
  const { record } = useHistoryTexts();
  const found = useMemo(() => {
    const ids = version >= 0 ? [...repository.knownFingerprints().keys()] : [];
    return ids
      .flatMap((id) => records.of(id).events.map((event) => ({ id, event })))
      .filter(({ event }) => event.date === today)
      .at(-1);
  }, [repository, records, version, today]);
  if (!found) return fallback;
  const text = t('line.record', {
    name: repository.nameOf(found.id),
    record: record(found.event),
  });
  return (
    <LineView
      text={text}
      symbol="trophy.fill"
      onWhy={() => router.push({ pathname: '/workout/line', params: { kind: 'record' } })}
    />
  );
}
