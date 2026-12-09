import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { IconSquare, ListGroup, ListRow, Note, Sheet } from '@/ui';

import { useReadPaper } from './useReadPaper';

/** OnbWlasnyStart. */
export function OwnPlanSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const paper = useReadPaper();
  const go = (href: Href) => {
    router.back();
    router.push(href);
  };
  return (
    <Sheet title={t('ownPlan.title')} closeLabel={t('close')} onClose={() => router.back()}>
      <ListGroup>
        <ListRow
          title={t('ownPlan.paste')}
          subtitle={t('ownPlan.pasteDetail')}
          icon={<IconSquare symbol="doc.on.clipboard" tone="tint" />}
          onPress={() => go('/plan/paste')}
        />
        <ListRow
          title={t('ownPlan.byHand')}
          subtitle={t('ownPlan.byHandDetail')}
          icon={<IconSquare symbol="pencil" tone="tint" />}
          onPress={() => go({ pathname: '/plan/day/[id]', params: { id: 'new' } })}
        />
        {paper ? (
          <ListRow
            title={t('ownPlan.photo')}
            subtitle={paper.isReading ? t('ownPlan.reading') : t('ownPlan.photoDetail')}
            icon={<IconSquare symbol="doc.text.viewfinder" tone="tint" />}
            {...(paper.isReading ? {} : { onPress: paper.start })}
          />
        ) : null}
      </ListGroup>
      <Note text={t('ownPlan.note')} />
    </Sheet>
  );
}
