import { createContext, useContext, type ReactNode } from 'react';

import type { SignIn } from '../application/signIn';

/** Signs in and opens the account; tells only what went wrong, if anything did. */
export type Enter = () => Promise<
  Extract<Awaited<ReturnType<SignIn>>, { ok: false }>['error'] | null
>;

const EnterContext = createContext<Enter | null>(null);

interface AccountProviderProps {
  readonly enter: Enter;
  readonly children: ReactNode;
}

export const AccountProvider = ({ enter, children }: AccountProviderProps) => (
  <EnterContext value={enter}>{children}</EnterContext>
);

export function useEnter(): Enter {
  const enter = useContext(EnterContext);
  if (!enter) throw new Error('useEnter needs an AccountProvider above');
  return enter;
}
