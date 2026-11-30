import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { exportCsv, useHistory } from '@/features/history';
import { shareText } from '@/platform/files/shareText';

import { useContainer } from './ContainerProvider';

const FILE = 'forma.csv';

/** Every set, in a file the person gives to whomever they like. */
export function useExport() {
  const { t } = useTranslation();
  const { errors } = useContainer();
  const { repository } = useHistory();
  const [hasFailed, setFailed] = useState(false);
  const run = async () => {
    setFailed(false);
    try {
      const columns = t('csv.columns').split(',');
      const sides = { both: '', left: t('workout.grid.left'), right: t('workout.grid.right') };
      await shareText(FILE, exportCsv(repository, { columns, sides, warmup: t('csv.yes') }));
    } catch (error) {
      errors.report(error);
      setFailed(true);
    }
  };
  return { share: () => void run(), hasFailed };
}
