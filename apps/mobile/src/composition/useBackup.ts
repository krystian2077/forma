import { useState } from 'react';

import { LocalDate } from '@/core/domain/LocalDate';
import { backupOf, parseBackup, restore, type Restored } from '@/platform/db/backup';
import { pickText } from '@/platform/files/pickText';
import { shareText } from '@/platform/files/shareText';

import { useAccountScope } from './AccountScopeContext';
import { useContainer } from './ContainerProvider';

type State =
  | { readonly kind: 'idle' | 'failed' | 'notABackup' | 'notSynced' }
  | { readonly kind: 'restored'; readonly restored: Restored };

/** A whole copy in a file, and back: nothing needs an account or a server (docs/22 §8). */
export function useBackup() {
  const { clock, errors } = useContainer();
  const { scope } = useAccountScope();
  const [state, setState] = useState<State>({ kind: 'idle' });
  const attempt = async (work: () => Promise<State>) => {
    try {
      setState(await work());
    } catch (error) {
      errors.report(error);
      setState({ kind: 'failed' });
    }
  };
  const save = () =>
    attempt(async () => {
      if (!scope) return { kind: 'idle' };
      const now = clock.now();
      const name = `forma-kopia-${LocalDate.fromInstant(now).toString()}.json`;
      await shareText(name, backupOf(scope.local, now.getTime()));
      return { kind: 'idle' };
    });
  const bringBack = () =>
    attempt(async () => {
      const text = await pickText();
      if (text === null || !scope) return { kind: 'idle' };
      // Before the first synchronization the phone does not know what changed elsewhere.
      if (scope.sync.current().last !== 'Done') return { kind: 'notSynced' };
      const backup = parseBackup(text);
      if (!backup) return { kind: 'notABackup' };
      return { kind: 'restored', restored: restore(scope.local, backup) };
    });
  return { state, save: () => void save(), bringBack: () => void bringBack() };
}
