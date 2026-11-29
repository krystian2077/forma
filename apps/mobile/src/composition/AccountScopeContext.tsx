import { createContext, useContext, useMemo, type ReactNode } from 'react';

import type { AccountScope } from './AccountScope';
import type { ActiveAccount } from './ActiveAccount';

interface Opened {
  readonly active: ActiveAccount;
  readonly scope: AccountScope | null;
}

const AccountScopeContext = createContext<Opened | null>(null);

export function AccountScopeProvider({
  active,
  scope,
  children,
}: Opened & { children: ReactNode }) {
  const opened = useMemo(() => ({ active, scope }), [active, scope]);
  return <AccountScopeContext value={opened}>{children}</AccountScopeContext>;
}

export function useAccountScope(): Opened {
  const opened = useContext(AccountScopeContext);
  if (!opened) throw new Error('useAccountScope needs an AccountScopeProvider above');
  return opened;
}
