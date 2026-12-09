import { createContext, useContext } from 'react';

const PrimaryContext = createContext<(() => void) | null>(null);

/** What the main button of the workout does, for whoever saves a set another way. */
export const PrimaryActionProvider = PrimaryContext;

export function usePrimaryAction(): () => void {
  const action = useContext(PrimaryContext);
  if (!action) throw new Error('usePrimaryAction needs the workout screen above');
  return action;
}
